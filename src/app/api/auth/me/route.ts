import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig, parseServiceNotices } from "@/lib/config";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  const cfg = await getSystemConfig();
  return NextResponse.json({
    user,
    config: {
      siteName: cfg.siteName,
      upstreamConfigured: Boolean(cfg.effectiveUpstreamApiKey),
      upiId: cfg.upiId,
      upiNote: cfg.upiNote,
      cryptoAddress: cfg.cryptoAddress,
      cryptoFeePercent: cfg.cryptoFeePercent,
      affiliatePercent: cfg.affiliatePercent,
      supportTelegram: cfg.supportTelegram,
      supportWhatsapp: cfg.supportWhatsapp,
      supportEmail: cfg.supportEmail,
      serviceNotices: parseServiceNotices(cfg.serviceNoticesJson),
    },
  });
}
