import { prisma } from "./prisma";

export async function getSystemConfig() {
  let config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.systemConfig.create({
      data: {
        id: 1,
        siteName: process.env.NEXT_PUBLIC_SITE_NAME || "RISX-SMS",
        upstreamApiUrl:
          process.env.SASTASMS_API_URL || "https://sastasms.pro/stubs/handler_api.php",
        upstreamApiKey: process.env.SASTASMS_API_KEY || "",
      },
    });
  }

  const effectiveKey = config.upstreamApiKey || process.env.SASTASMS_API_KEY || "";
  const effectiveTelegramBotToken =
    config.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "";
  const effectiveTelegramBotUsername = (
    config.telegramBotUsername ||
    process.env.TELEGRAM_BOT_USERNAME ||
    ""
  ).replace(/^@/, "");
  const effectiveTelegramWebhookSecret =
    config.telegramWebhookSecret || process.env.TELEGRAM_WEBHOOK_SECRET || "";
  const rawAdminIds = config.telegramAdminIds || process.env.TELEGRAM_ADMIN_IDS || "";
  const effectiveTelegramAdminIds = rawAdminIds
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    ...config,
    effectiveUpstreamApiKey: effectiveKey,
    effectiveTelegramBotToken,
    effectiveTelegramBotUsername,
    effectiveTelegramWebhookSecret,
    effectiveTelegramAdminIds,
  };
}

export function parseServiceNotices(jsonStr: string): Record<string, string> {
  try {
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
