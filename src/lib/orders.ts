import { prisma } from "./prisma";
import { getSystemConfig } from "./config";
import { round2 } from "./currency";
import {
  applyMarkup,
  fetchServiceCountryOffers,
  fetchUpstreamServices,
  upstreamGetNumber,
  upstreamGetStatusV2,
  upstreamRegetNumber,
  upstreamSetStatus,
} from "./sastasms";
import { dispatchUserWebhook } from "./webhook";

async function refundOrderAtomically(orderId: number, reasonStatus: "cancelled" | "expired" | "failed") {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order) return null;
    if (order.refunded) {
      return tx.order.update({
        where: { id: orderId },
        data: { status: reasonStatus },
      });
    }

    const claimed = await tx.order.updateMany({
      where: { id: orderId, refunded: false },
      data: {
        refunded: true,
        status: reasonStatus,
      },
    });
    if (claimed.count === 0) {
      return tx.order.findUnique({ where: { id: orderId } });
    }

    const user = await tx.user.findUnique({
      where: { id: order.userId },
      select: { balance: true },
    });
    const balanceBefore = round2(user?.balance ?? 0);
    const balanceAfter = round2(balanceBefore + order.sellPrice);

    await tx.user.update({
      where: { id: order.userId },
      data: { balance: balanceAfter },
    });

    await tx.transaction.create({
      data: {
        userId: order.userId,
        type: "REFUND",
        amount: order.sellPrice,
        balanceBefore,
        balanceAfter,
        description: `Refund for ${order.serviceName} (#${order.id})`,
        referenceId: String(order.id),
      },
    });

    return tx.order.findUnique({ where: { id: orderId } });
  });
}

async function awardAffiliateCommission(orderId: number) {
  const cfg = await getSystemConfig();
  const rate = cfg.affiliatePercent;
  if (rate <= 0) return;

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        user: { select: { id: true, referredById: true } },
      },
    });
    if (!order || order.commissionPaid || !order.user.referredById) return;

    const claimed = await tx.order.updateMany({
      where: { id: orderId, commissionPaid: false },
      data: { commissionPaid: true },
    });
    if (claimed.count === 0) return;

    const commissionAmount = round2(order.sellPrice * (rate / 100));
    if (commissionAmount <= 0) return;

    const referrer = await tx.user.findUnique({
      where: { id: order.user.referredById },
      select: { id: true, balance: true },
    });
    if (!referrer) return;

    const balanceBefore = round2(referrer.balance);
    const balanceAfter = round2(balanceBefore + commissionAmount);

    await tx.user.update({
      where: { id: referrer.id },
      data: { balance: balanceAfter },
    });

    await tx.commission.create({
      data: {
        referrerId: referrer.id,
        refereeId: order.user.id,
        orderId: order.id,
        serviceCode: order.serviceCode,
        orderAmount: order.sellPrice,
        ratePercent: rate,
        commissionAmount,
      },
    });

    await tx.transaction.create({
      data: {
        userId: referrer.id,
        type: "COMMISSION",
        amount: commissionAmount,
        balanceBefore,
        balanceAfter,
        description: `Affiliate ${rate}% commission from order #${order.id}`,
        referenceId: String(order.id),
      },
    });
  });
}

export async function buyNumberForUser(params: {
  userId: string;
  service: string;
  country?: string;
  maxPrice?: number;
  operator?: string;
  exceptProviders?: string;
}) {
  const cfg = await getSystemConfig();
  if (!cfg.effectiveUpstreamApiKey) {
    return {
      ok: false as const,
      status: 503,
      code: "UPSTREAM_NOT_CONFIGURED",
      message: "SastaSMS upstream API key is not configured yet. Ask the admin to add it in /admin.",
    };
  }

  const servicesCatalog = await fetchUpstreamServices();
  const svcMeta = servicesCatalog.services.find((s) => s.code === params.service);
  let estimatedSellPrice = svcMeta?.price ?? 15;
  let countryName = params.country ? `Country #${params.country}` : "Any Country";

  if (params.country) {
    const offersRes = await fetchServiceCountryOffers(params.service);
    const match = offersRes.offers.find((o) => o.country_code === params.country);
    if (match) {
      estimatedSellPrice = match.price;
      countryName = match.country_name;
    }
  }

  if (params.maxPrice && params.maxPrice > 0) {
    estimatedSellPrice = Math.min(estimatedSellPrice, params.maxPrice);
  }
  const holdAmount = round2(Math.max(0.01, estimatedSellPrice));

  // Atomic wallet deduction + pending order creation
  const holdResult = await prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: params.userId },
      select: { id: true, balance: true },
    });
    if (!user) return { ok: false as const, code: "BAD_KEY", message: "User not found" };
    if (user.balance < holdAmount) {
      return {
        ok: false as const,
        code: "NO_BALANCE",
        message: `Insufficient balance. Required: ₹${holdAmount.toFixed(2)}, Available: ₹${user.balance.toFixed(2)}`,
      };
    }

    const updated = await tx.user.updateMany({
      where: { id: params.userId, balance: { gte: holdAmount } },
      data: { balance: { decrement: holdAmount } },
    });
    if (updated.count === 0) {
      return { ok: false as const, code: "NO_BALANCE", message: "Insufficient wallet balance" };
    }

    const balanceBefore = round2(user.balance);
    const balanceAfter = round2(balanceBefore - holdAmount);

    const order = await tx.order.create({
      data: {
        userId: params.userId,
        serviceCode: params.service,
        serviceName: svcMeta?.name || params.service.toUpperCase(),
        countryCode: params.country || "any",
        countryName,
        sellPrice: holdAmount,
        multiSms: Boolean(svcMeta?.multi_sms),
        status: "pending",
      },
    });

    await tx.transaction.create({
      data: {
        userId: params.userId,
        type: "SPEND",
        amount: holdAmount,
        balanceBefore,
        balanceAfter,
        description: `Purchase ${svcMeta?.name || params.service} (#${order.id})`,
        referenceId: String(order.id),
      },
    });

    return { ok: true as const, order };
  });

  if (!holdResult.ok) {
    return {
      ok: false as const,
      status: holdResult.code === "NO_BALANCE" ? 402 : 400,
      code: holdResult.code,
      message: holdResult.message,
    };
  }

  const maxUpstreamPrice = params.maxPrice
    ? round2(params.maxPrice / (1 + Math.max(0, cfg.markupPercent) / 100))
    : undefined;

  const upstream = await upstreamGetNumber({
    service: params.service,
    country: params.country,
    maxPrice: maxUpstreamPrice,
    operator: params.operator,
    exceptProviders: params.exceptProviders,
  });

  if (!upstream.ok) {
    await refundOrderAtomically(holdResult.order.id, "failed");
    return {
      ok: false as const,
      status: 400,
      code: upstream.code,
      message: upstream.message,
    };
  }

  const d = upstream.data;
  const actualUpstreamPrice = Number(d.price) || 0;
  const actualSellPrice = applyMarkup(actualUpstreamPrice, cfg.markupPercent, cfg.minMarkupInr);
  const diff = round2(holdAmount - actualSellPrice);

  // Reconcile price difference if upstream charged less or slightly different
  if (Math.abs(diff) >= 0.01) {
    await prisma.$transaction(async (tx) => {
      const u = await tx.user.findUnique({
        where: { id: params.userId },
        select: { balance: true },
      });
      if (!u) return;
      if (diff > 0) {
        const before = round2(u.balance);
        const after = round2(before + diff);
        await tx.user.update({ where: { id: params.userId }, data: { balance: after } });
        await tx.transaction.create({
          data: {
            userId: params.userId,
            type: "REFUND",
            amount: diff,
            balanceBefore: before,
            balanceAfter: after,
            description: `Price adjustment refund for order #${holdResult.order.id}`,
            referenceId: String(holdResult.order.id),
          },
        });
      } else {
        const extra = Math.abs(diff);
        if (u.balance >= extra) {
          const before = round2(u.balance);
          const after = round2(before - extra);
          await tx.user.update({ where: { id: params.userId }, data: { balance: after } });
          await tx.transaction.create({
            data: {
              userId: params.userId,
              type: "SPEND",
              amount: extra,
              balanceBefore: before,
              balanceAfter: after,
              description: `Price adjustment for order #${holdResult.order.id}`,
              referenceId: String(holdResult.order.id),
            },
          });
        }
      }
    });
  }

  const expiresIn = Number(d.expires_in) || 1200;
  const updatedOrder = await prisma.order.update({
    where: { id: holdResult.order.id },
    data: {
      upstreamActivationId: String(d.activation_id),
      upstreamOrderId: d.order_id ? String(d.order_id) : null,
      serviceName: d.service || holdResult.order.serviceName,
      countryCode: d.country_code ? String(d.country_code) : holdResult.order.countryCode,
      countryName: d.country || holdResult.order.countryName,
      phoneNumber: d.number || d.phone_number || null,
      providerId: d.provider_id ?? null,
      operatorId: params.operator ?? null,
      upstreamPrice: actualUpstreamPrice,
      sellPrice: actualSellPrice,
      multiSms: typeof d.multi_sms === "boolean" ? d.multi_sms : holdResult.order.multiSms,
      cancelLockSeconds: Number(d.cancel_lock) || 60,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
      status: "active",
    },
  });

  return { ok: true as const, order: updatedOrder };
}

export async function syncOrderWithUpstream(orderId: number) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return null;

  if (["completed", "cancelled", "expired", "failed"].includes(order.status)) {
    return order;
  }

  if (!order.upstreamActivationId) {
    return order;
  }

  const res = await upstreamGetStatusV2(order.upstreamActivationId);
  if (!res.ok) {
    if (order.expiresAt && Date.now() > order.expiresAt.getTime() && !order.otpCode) {
      return refundOrderAtomically(order.id, "expired");
    }
    return order;
  }

  const data = res.data;
  const previousSms: Array<{ code: string; text: string; time?: string }> = (() => {
    try {
      return JSON.parse(order.allSmsJson || "[]");
    } catch {
      return [];
    }
  })();

  const incomingSms =
    data.all_sms && data.all_sms.length > 0
      ? data.all_sms
      : data.code
      ? [{ code: data.code, text: data.text || data.code, time: new Date().toISOString() }]
      : [];

  if (data.status === "cancelled" || data.status === "expired") {
    if (incomingSms.length === 0) {
      return refundOrderAtomically(order.id, data.status);
    }
  }

  let nextStatus = order.status;
  if (data.status === "completed") nextStatus = "completed";
  else if (data.status === "waiting_next") nextStatus = "waiting_next";
  else if (incomingSms.length > 0 && !order.multiSms) nextStatus = "completed";
  else if (incomingSms.length > 0) nextStatus = "active";

  const latestCode = data.code || incomingSms[incomingSms.length - 1]?.code || order.otpCode;
  const latestText = data.text || incomingSms[incomingSms.length - 1]?.text || order.smsText;

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: nextStatus,
      otpCode: latestCode,
      smsText: latestText,
      allSmsJson: JSON.stringify(incomingSms),
      completedAt: nextStatus === "completed" && !order.completedAt ? new Date() : order.completedAt,
    },
  });

  if (incomingSms.length > 0) {
    await awardAffiliateCommission(order.id);
  }

  // Dispatch webhook for each newly received SMS
  if (incomingSms.length > previousSms.length) {
    for (let i = previousSms.length; i < incomingSms.length; i++) {
      const sms = incomingSms[i];
      await dispatchUserWebhook({
        userId: order.userId,
        event: "sms",
        sequence: i + 1,
        payload: {
          activationId: String(order.upstreamActivationId || order.id),
          orderId: String(order.id),
          service: order.serviceCode,
          text: sms.text || sms.code,
          code: sms.code,
          country: Number(order.countryCode) || 0,
          receivedAt: sms.time || new Date().toISOString(),
        },
      });
    }
  }

  return updated;
}

export async function updateOrderStatusForUser(params: {
  order: {
    id: number;
    userId: string;
    upstreamActivationId: string | null;
    status: string;
    otpCode: string | null;
    multiSms: boolean;
  };
  statusAction: number;
}) {
  const { order, statusAction } = params;
  if (!order.upstreamActivationId) {
    return {
      ok: false as const,
      code: "NO_ACTIVATION",
      message: "Order has no upstream activation ID",
    };
  }

  const upstream = await upstreamSetStatus(order.upstreamActivationId, statusAction);
  if (!upstream.ok) {
    return {
      ok: false as const,
      code: upstream.code,
      message: upstream.message,
      waitSeconds: upstream.waitSeconds,
    };
  }

  if (statusAction === -1 || statusAction === 8) {
    const refundedOrder = await refundOrderAtomically(order.id, "cancelled");
    return { ok: true as const, code: "ACCESS_CANCEL", order: refundedOrder };
  }

  if (statusAction === 1) {
    return { ok: true as const, code: "ACCESS_READY", order };
  }

  if (statusAction === 3) {
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: "waiting_next" },
    });
    return { ok: true as const, code: "ACCESS_RETRY_GET", order: updated };
  }

  if (statusAction === 6) {
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status: "completed", completedAt: new Date() },
    });
    if (order.otpCode) {
      await awardAffiliateCommission(order.id);
    }
    return { ok: true as const, code: "ACCESS_ACTIVATION", order: updated };
  }

  return { ok: false as const, code: "BAD_STATUS", message: "Unsupported status code" };
}

export async function regetOrderForUser(orderId: number, userId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });
  if (!order || !order.upstreamActivationId) {
    return { ok: false as const, code: "NO_ACTIVATION", message: "Activation not found" };
  }

  const cfg = await getSystemConfig();
  const chargeAmount = order.sellPrice;

  const held = await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (!u || u.balance < chargeAmount) return false;
    const res = await tx.user.updateMany({
      where: { id: userId, balance: { gte: chargeAmount } },
      data: { balance: { decrement: chargeAmount } },
    });
    return res.count > 0;
  });

  if (!held) {
    return { ok: false as const, code: "NO_BALANCE", message: "Insufficient wallet balance" };
  }

  const upstream = await upstreamRegetNumber(order.upstreamActivationId);
  if (!upstream.ok) {
    // Refund hold
    await prisma.user.update({
      where: { id: userId },
      data: { balance: { increment: chargeAmount } },
    });
    return { ok: false as const, code: upstream.code, message: upstream.message };
  }

  const actualSellPrice = applyMarkup(upstream.data.price, cfg.markupPercent, cfg.minMarkupInr);
  const diff = round2(chargeAmount - actualSellPrice);
  if (diff > 0.01) {
    await prisma.user.update({
      where: { id: userId },
      data: { balance: { increment: diff } },
    });
  }

  const expiresIn = Number(upstream.data.expires_in) || 1200;
  const newOrder = await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUnique({ where: { id: userId }, select: { balance: true } });
    const after = round2(u?.balance ?? 0);
    const created = await tx.order.create({
      data: {
        userId,
        upstreamActivationId: String(upstream.data.new_activation_id),
        upstreamOrderId: upstream.data.new_order_id ? String(upstream.data.new_order_id) : null,
        serviceCode: order.serviceCode,
        serviceName: order.serviceName,
        countryCode: order.countryCode,
        countryName: order.countryName,
        phoneNumber: upstream.data.number,
        providerId: order.providerId,
        upstreamPrice: upstream.data.price,
        sellPrice: actualSellPrice,
        multiSms: order.multiSms,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
        status: "active",
      },
    });
    await tx.transaction.create({
      data: {
        userId,
        type: "SPEND",
        amount: actualSellPrice,
        balanceBefore: round2(after + actualSellPrice),
        balanceAfter: after,
        description: `Re-get ${order.serviceName} (#${created.id})`,
        referenceId: String(created.id),
      },
    });
    return created;
  });

  return { ok: true as const, order: newOrder };
}
