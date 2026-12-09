import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSystemConfig } from "@/lib/config";
import { TelegramUpdate } from "@/lib/telegram";
import { handleTelegramUpdate } from "@/lib/telegram-bot";

function verifySecretToken(headerToken: string | null, expectedSecret: string): boolean {
  if (!expectedSecret) return true;
  if (!headerToken) return false;
  const a = Buffer.from(headerToken);
  const b = Buffer.from(expectedSecret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET() {
  const cfg = await getSystemConfig();
  return NextResponse.json({
    ok: true,
    configured: Boolean(cfg.effectiveTelegramBotToken),
    botUsername: cfg.effectiveTelegramBotUsername || null,
  });
}

export async function POST(request: Request) {
  const cfg = await getSystemConfig();
  const headerSecret = request.headers.get("x-telegram-bot-api-secret-token");

  if (!verifySecretToken(headerSecret, cfg.effectiveTelegramWebhookSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const update = (await request.json()) as TelegramUpdate;
    await handleTelegramUpdate(update);
  } catch (err) {
    console.error("Telegram webhook error:", err);
  }

  return NextResponse.json({ ok: true });
}
