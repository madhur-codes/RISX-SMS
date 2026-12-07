import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncOrderWithUpstream } from "@/lib/orders";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const allUserOrders = await prisma.order.findMany({
    where: { userId: user.id },
    select: { status: true, sellPrice: true, otpCode: true, refunded: true },
  });

  let orders = await prisma.order.findMany({
    where,
    orderBy,
    take: 250,
  });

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

  const totalOrders = allUserOrders.length;
  const completedCount = allUserOrders.filter((o) => o.status === "completed").length;
  const activeCount = allUserOrders.filter((o) =>
    ["pending", "active", "waiting_next"].includes(o.status)
  ).length;
  const cancelledCount = allUserOrders.filter((o) =>
    ["cancelled", "expired", "failed"].includes(o.status)
  ).length;
  const smsReceivedCount = allUserOrders.filter((o) => Boolean(o.otpCode)).length;
  const totalSpent = allUserOrders
    .filter((o) => !o.refunded)
    .reduce((acc, o) => acc + o.sellPrice, 0);
  const successRate =
    totalOrders > 0 ? Math.round((smsReceivedCount / totalOrders) * 1000) / 10 : 0;

  const refreshedUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { balance: true },
  });

  return NextResponse.json({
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
  });
}
