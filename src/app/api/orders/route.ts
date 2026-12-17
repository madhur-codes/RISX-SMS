import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncOrderWithUpstream } from "@/lib/orders";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const sp = request.nextUrl.searchParams;
  const sync = sp.get("sync") === "1";

  if (sync) {
    const activeOrders = await prisma.order.findMany({
      where: { userId: user.id, status: { in: ["pending", "active", "waiting_next"] } },
      select: { id: true },
    });
    await Promise.all(activeOrders.map((o) => syncOrderWithUpstream(o.id)));
  }

  const statusFilter = sp.get("status") || "all";
  const search = (sp.get("search") || "").trim().toLowerCase();
  const from = sp.get("from");
  const to = sp.get("to");
  const sort = sp.get("sort") || "newest";
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const limit = Math.min(250, Math.max(10, Number(sp.get("limit") || 250) || 250));

  const where: Record<string, unknown> = { userId: user.id };
  if (statusFilter !== "all") {
    if (statusFilter === "active") {
      where.status = { in: ["pending", "active", "waiting_next"] };
    } else {
      where.status = statusFilter;
    }
  }
  if (from || to) {
    const createdAt: Record<string, Date> = {};
    if (from) createdAt.gte = new Date(`${from}T00:00:00.000Z`);
    if (to) createdAt.lte = new Date(`${to}T23:59:59.999Z`);
    where.createdAt = createdAt;
  }

  const orderBy =
    sort === "oldest"
      ? { createdAt: "asc" as const }
      : sort === "price_desc"
      ? { sellPrice: "desc" as const }
      : sort === "price_asc"
      ? { sellPrice: "asc" as const }
      : sort === "service_asc"
      ? { serviceName: "asc" as const }
      : { createdAt: "desc" as const };

  const [groupedStats, smsReceivedCount, ordersRaw, refreshedUser] = await Promise.all([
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
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    sync
      ? prisma.user.findUnique({
          where: { id: user.id },
          select: { balance: true },
        })
      : Promise.resolve({ balance: user.balance }),
  ]);

  let orders = ordersRaw;
  if (search) {
    orders = orders.filter(
      (o) =>
        o.serviceName.toLowerCase().includes(search) ||
        o.serviceCode.toLowerCase().includes(search) ||
        o.countryName.toLowerCase().includes(search) ||
        (o.phoneNumber || "").toLowerCase().includes(search) ||
        (o.otpCode || "").toLowerCase().includes(search) ||
        String(o.id).includes(search)
    );
  }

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

  return NextResponse.json(
    {
      orders,
      balance: refreshedUser?.balance ?? user.balance,
      stats: {
        totalOrders,
        completedCount,
        activeCount,
        cancelledCount,
        smsReceivedCount,
        totalSpent: Math.round(totalSpent * 100) / 100,
        successRate,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
