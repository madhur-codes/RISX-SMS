import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import {
  getTelegramMe,
  setTelegramMyCommands,
  setTelegramWebhook,
} from "@/lib/telegram";

export async function POST(request: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const cfg = await getSystemConfig();

  const token =
    typeof body.telegramBotToken === "string" && body.telegramBotToken.trim()
      ? body.telegramBotToken.trim()
      : cfg.effectiveTelegramBotToken;

  if (!token) {
    return NextResponse.json(
      { error: "Telegram Bot Token is required before registering webhook" },
      { status: 400 }
    );
  }

  const secret =
    cfg.effectiveTelegramWebhookSecret || crypto.randomBytes(24).toString("hex");

  const reqUrl = new URL(request.url);
  const customBaseUrl =
    typeof body.baseUrl === "string" && body.baseUrl.trim()
      ? body.baseUrl.trim().replace(/\/+$/, "")
      : reqUrl.origin;

  if (!customBaseUrl.startsWith("https://")) {
    return NextResponse.json(
      {
        error:
          "Telegram requires an HTTPS webhook URL. Deploy to Vercel (or use an HTTPS tunnel) and try again.",
      },
      { status: 400 }
    );
  }

  const meRes = await getTelegramMe(token);
  if (!meRes.ok) {
    return NextResponse.json(
      { error: `Invalid Bot Token: ${meRes.description}` },
      { status: 400 }
    );
  }

  const webhookUrl = `${customBaseUrl}/api/telegram/webhook`;
  const hookRes = await setTelegramWebhook(webhookUrl, secret, token);
  if (!hookRes.ok) {
    return NextResponse.json(
      { error: `Failed to set webhook: ${hookRes.description}` },
      { status: 400 }
    );
  }

  await setTelegramMyCommands(token).catch(() => {});

  const botUsername = meRes.result.username || cfg.effectiveTelegramBotUsername || "";
  await prisma.systemConfig.upsert({
    where: { id: 1 },
    update: {
      telegramBotToken: token,
      telegramWebhookSecret: secret,
      ...(botUsername ? { telegramBotUsername: botUsername } : {}),
    },
    create: {
      id: 1,
      telegramBotToken: token,
      telegramWebhookSecret: secret,
      telegramBotUsername: botUsername,
    },
  });

  return NextResponse.json({
    ok: true,
    botUsername,
    webhookUrl,
  });
}
