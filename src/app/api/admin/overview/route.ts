import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { fetchUpstreamBalance } from "@/lib/sastasms";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const checkBalance = request.nextUrl.searchParams.get("checkBalance") === "1";
  const userSearch = (request.nextUrl.searchParams.get("userSearch") || "").trim();
  const userWhere = userSearch
    ? {
        OR: [
          { name: { contains: userSearch, mode: "insensitive" as const } },
          { email: { contains: userSearch, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [cfg, deposits, users, giftCodes, orderAgg, totalUsers, pendingDeposits] = await Promise.all([
    getSystemConfig(),
    prisma.depositRequest.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.user.findMany({
      where: userWhere,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        balance: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.giftCode.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.order.aggregate({
      _count: { id: true },
      _sum: { sellPrice: true, upstreamPrice: true },
      where: { refunded: false },
    }),
    prisma.user.count(),
    prisma.depositRequest.count({ where: { status: "PENDING" } }),
  ]);

  let upstreamBalance: { ok: boolean; balance?: number; error?: string } | null = null;
  if (checkBalance) {
    const res = await fetchUpstreamBalance();
    upstreamBalance = res.ok
      ? { ok: true, balance: res.data.balance }
      : { ok: false, error: res.message };
  }

  return NextResponse.json({
    config: {
      siteName: cfg.siteName,
      upstreamApiUrl: cfg.upstreamApiUrl,
      hasUpstreamApiKey: Boolean(cfg.effectiveUpstreamApiKey),
      upstreamApiKeyMasked: cfg.effectiveUpstreamApiKey
        ? `${cfg.effectiveUpstreamApiKey.slice(0, 6)}••••${cfg.effectiveUpstreamApiKey.slice(-4)}`
        : "",
      markupPercent: cfg.markupPercent,
      minMarkupInr: cfg.minMarkupInr,
      affiliatePercent: cfg.affiliatePercent,
      upiId: cfg.upiId,
      upiNote: cfg.upiNote,
      cryptoAddress: cfg.cryptoAddress,
      cryptoFeePercent: cfg.cryptoFeePercent,
      supportTelegram: cfg.supportTelegram,
      supportWhatsapp: cfg.supportWhatsapp,
      supportEmail: cfg.supportEmail,
      serviceNoticesJson: cfg.serviceNoticesJson,
      hasTelegramBotToken: Boolean(cfg.effectiveTelegramBotToken),
      telegramBotTokenMasked: cfg.effectiveTelegramBotToken
        ? `${cfg.effectiveTelegramBotToken.slice(0, 6)}••••${cfg.effectiveTelegramBotToken.slice(-4)}`
        : "",
      telegramBotUsername: cfg.effectiveTelegramBotUsername,
      telegramAdminIds: cfg.effectiveTelegramAdminIds.join(", "),
      hasTelegramWebhookSecret: Boolean(cfg.effectiveTelegramWebhookSecret),
    },
    upstreamBalance,
    stats: {
      totalUsers,
      pendingDeposits,
      paidOrders: orderAgg._count.id,
      grossRevenue: Math.round((orderAgg._sum.sellPrice ?? 0) * 100) / 100,
      upstreamCost: Math.round((orderAgg._sum.upstreamPrice ?? 0) * 100) / 100,
    },
    deposits,
    users,
    giftCodes,
  },
  { headers: { "Cache-Control": "private, no-store" } }
  );
}
