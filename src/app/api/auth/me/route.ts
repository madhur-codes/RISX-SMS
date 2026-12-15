import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig, parseServiceNotices } from "@/lib/config";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    const optional = request.nextUrl.searchParams.get("optional") === "1";
    return NextResponse.json(
      { user: null },
      { status: optional ? 200 : 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }
  const { telegramId, ...safeUser } = user;
  const cfg = await getSystemConfig();
  return NextResponse.json(
    {
      user: {
        ...safeUser,
        telegramConnected: Boolean(telegramId),
      },
      config: {
        siteName: cfg.siteName,
        upstreamConfigured: Boolean(cfg.effectiveUpstreamApiKey),
        upiId: cfg.upiId,
        upiNote: cfg.upiNote,
        cryptoAddress: cfg.cryptoAddress,
        cryptoFeePercent: cfg.cryptoFeePercent,
        affiliatePercent: cfg.affiliatePercent,
        supportTelegram: cfg.supportTelegram,
        telegramBotUsername: cfg.telegramBotUsername,
        serviceNotices: parseServiceNotices(cfg.serviceNoticesJson),
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
