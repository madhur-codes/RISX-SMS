import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig, parseServiceNotices } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { fetchServiceCountryOffers, fetchUpstreamServices } from "@/lib/sastasms";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const [cfg, servicesRes, groupedStats, smsReceivedCount, orders, waOffersRes, tgOffersRes] =
    await Promise.all([
      getSystemConfig(),
      fetchUpstreamServices(false),
      prisma.order.groupBy({
        by: ["status", "refunded"],
        where: { userId: user.id },
        _count: { _all: true },
        _sum: { sellPrice: true },
      }),
      prisma.order.count({
        where: { userId: user.id, otpCode: { not: null } },
      }),
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      fetchServiceCountryOffers("wa", false),
      fetchServiceCountryOffers("tg", false),
    ]);

  let totalOrders = 0;
  let completedCount = 0;
  let activeCount = 0;
  let cancelledCount = 0;
  let totalSpent = 0;

  for (const row of groupedStats) {
    const cnt = row._count._all;
    totalOrders += cnt;
    if (row.status === "completed") completedCount += cnt;
    if (row.status === "pending" || row.status === "active" || row.status === "waiting_next") {
      activeCount += cnt;
    }
    if (row.status === "cancelled" || row.status === "expired" || row.status === "failed") {
      cancelledCount += cnt;
    }
    if (!row.refunded) {
      totalSpent += row._sum.sellPrice ?? 0;
    }
  }

  const successRate =
    totalOrders > 0 ? Math.round((smsReceivedCount / totalOrders) * 1000) / 10 : 0;

  // Send top 80 popular/sorted services for instant startup (~4 KB compressed vs 385 KB raw)
  const initialServices = servicesRes.services.slice(0, 80);

  const { telegramId, ...safeUser } = user;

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
      services: initialServices,
      totalServices: servicesRes.services.length,
      orders,
      stats: {
        totalOrders,
        completedCount,
        activeCount,
        cancelledCount,
        smsReceivedCount,
        totalSpent: Math.round(totalSpent * 100) / 100,
        successRate,
      },
      prefetchedOffers: {
        wa: waOffersRes.offers || [],
        tg: tgOffersRes.offers || [],
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
