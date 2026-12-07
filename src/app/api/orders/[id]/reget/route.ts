import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { regetOrderForUser } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId)) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const res = await regetOrderForUser(orderId, user.id);
  if (!res.ok) {
    return NextResponse.json({ error: res.message, code: res.code }, { status: 400 });
  }

  const refreshedUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { balance: true },
  });

  return NextResponse.json({
    order: res.order,
    balance: refreshedUser?.balance ?? user.balance,
  });
}
