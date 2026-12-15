import { NextResponse } from "next/server";
import { getSystemConfig } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { syncOrderWithUpstream } from "@/lib/orders";
import { escapeHtml, sendTelegramMessage } from "@/lib/telegram";
import { buildOrderCard } from "@/lib/telegram-bot";

function safeCountSms(allSmsJson: string): number {
  try {
    const arr = JSON.parse(allSmsJson || "[]");
    return Array.isArray(arr) ? arr.length : 0;
  } catch {
    return 0;
  }
}

async function runPoll(request: Request) {
  const cfg = await getSystemConfig();
  const expectedSecret = process.env.CRON_SECRET || cfg.effectiveTelegramWebhookSecret;
  if (expectedSecret) {
    const auth = request.headers.get("authorization") || "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
    if (token !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  if (!cfg.effectiveTelegramBotToken) {
    return NextResponse.json({ ok: false, error: "Telegram bot token not configured" });
  }

  const activeOrders = await prisma.order.findMany({
    where: {
      status: { in: ["pending", "active", "waiting_next"] },
      user: { telegramId: { not: null } },
    },
    include: {
      user: { select: { telegramId: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  const results = await Promise.allSettled(
    activeOrders.map(async (order) => {
      const prevCount = safeCountSms(order.allSmsJson);
      const updated = await syncOrderWithUpstream(order.id);
      if (!updated || !order.user.telegramId) {
        return { checked: 1, notified: 0 };
      }

      const nextCount = safeCountSms(updated.allSmsJson);
      const gotNewSms = nextCount > prevCount || (!order.otpCode && Boolean(updated.otpCode));
      const newlyRefunded = !order.refunded && updated.refunded;

      if (gotNewSms) {
        const card = buildOrderCard(updated);
        const header = `🔔 <b>New OTP Received!</b> (Order #${updated.id})\n\n`;
        await sendTelegramMessage(order.user.telegramId, `${header}${card.text}`, {
          replyMarkup: card.replyMarkup,
        }).catch(() => {});
        return { checked: 1, notified: 1 };
      } else if (newlyRefunded) {
        await sendTelegramMessage(
          order.user.telegramId,
          `⌛ <b>Order #${updated.id} ${escapeHtml(updated.status)}</b>\n\n💰 <b>₹${updated.sellPrice.toFixed(2)}</b> has been automatically refunded to your wallet.`
        ).catch(() => {});
        return { checked: 1, notified: 1 };
      }

      return { checked: 1, notified: 0 };
    })
  );

  let checked = 0;
  let notified = 0;
  for (const res of results) {
    if (res.status === "fulfilled") {
      checked += res.value.checked;
      notified += res.value.notified;
    }
  }

  return NextResponse.json({ ok: true, checked, notified });
}

export async function GET(request: Request) {
  return runPoll(request);
}

export async function POST(request: Request) {
  return runPoll(request);
}
