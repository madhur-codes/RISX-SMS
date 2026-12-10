import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig } from "@/lib/config";
import { round2 } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

function maskName(name: string, email: string): string {
  const base = name || email.split("@")[0] || "User";
  if (base.length <= 2) return `${base[0]}***`;
  return `${base.slice(0, 2)}***${base.slice(-1)}`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [cfg, commissions, referrals] = await Promise.all([
    getSystemConfig(),
    prisma.commission.findMany({
      where: { referrerId: user.id },
      include: { referee: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.user.findMany({
      where: { referredById: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        orders: { select: { id: true }, take: 1 },
        depositRequests: { where: { status: "APPROVED" }, select: { id: true }, take: 1 },
        commissionsGenerated: {
          where: { referrerId: user.id },
          select: { commissionAmount: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const totalEarned = round2(
    commissions.reduce((acc, c) => acc + c.commissionAmount, 0)
  );
  const todayEarned = round2(
    commissions
      .filter((c) => c.createdAt >= startOfToday)
      .reduce((acc, c) => acc + c.commissionAmount, 0)
  );
  const activeReferrals = referrals.filter(
    (r) => r.depositRequests.length > 0 || r.orders.length > 0
  ).length;

  return NextResponse.json({
    referralCode: user.referralCode,
    ratePercent: cfg.affiliatePercent,
    metrics: {
      totalEarned,
      todayEarned,
      totalReferrals: referrals.length,
      activeReferrals,
      ratePercent: cfg.affiliatePercent,
    },
    commissions: commissions.map((c) => ({
      id: c.id,
      referee: maskName(c.referee.name, c.referee.email),
      serviceCode: c.serviceCode,
      orderAmount: c.orderAmount,
      ratePercent: c.ratePercent,
      commissionAmount: c.commissionAmount,
      createdAt: c.createdAt,
    })),
    referrals: referrals.map((r) => ({
      id: r.id,
      referee: maskName(r.name, r.email),
      joinedAt: r.createdAt,
      active: r.depositRequests.length > 0 || r.orders.length > 0,
      totalCommission: round2(
        r.commissionsGenerated.reduce((acc, g) => acc + g.commissionAmount, 0)
      ),
    })),
  });
}
