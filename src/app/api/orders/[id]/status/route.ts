import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { syncOrderWithUpstream, updateOrderStatusForUser } from "@/lib/orders";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const [user, existing] = await Promise.all([
    getSessionUser(),
    prisma.order.findUnique({ where: { id: orderId } }),
  ]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const synced = await syncOrderWithUpstream(orderId);
  const balance =
    synced && synced.refunded && !existing.refunded
      ? (
          await prisma.user.findUnique({
            where: { id: user.id },
            select: { balance: true },
          })
        )?.balance ?? user.balance
      : user.balance;

  return NextResponse.json({
    order: synced,
    balance,
  });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const [user, order, body] = await Promise.all([
    getSessionUser(),
    prisma.order.findUnique({ where: { id: orderId } }),
    request.json().catch(() => ({})),
  ]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!order || order.userId !== user.id) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const statusAction = Number((body as { status?: unknown }).status);

  const res = await updateOrderStatusForUser({ order, statusAction });
  if (!res.ok) {
    return NextResponse.json(
      { error: res.message, code: res.code, waitSeconds: res.waitSeconds },
      { status: 400 }
    );
  }

  return NextResponse.json({
    code: res.code,
    order: res.order,
    balance: res.balance ?? user.balance,
  });
}
