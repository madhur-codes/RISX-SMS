import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { round2 } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();

  if (typeof body.role === "string" && ["USER", "ADMIN"].includes(body.role)) {
    await prisma.user.update({ where: { id }, data: { role: body.role } });
    return NextResponse.json({ ok: true });
  }

  const delta = round2(Number(body.amount));
  const note = String(body.note || "Admin balance adjustment").trim();
  if (!Number.isFinite(delta) || delta === 0) {
    return NextResponse.json({ error: "Non-zero amount is required" }, { status: 400 });
  }

  const res = await prisma.$transaction(async (tx) => {
    const target = await tx.user.findUnique({
      where: { id },
      select: { id: true, balance: true },
    });
    if (!target) return { ok: false as const, error: "User not found" };
    const before = round2(target.balance);
    const after = round2(Math.max(0, before + delta));
    await tx.user.update({ where: { id }, data: { balance: after } });
    await tx.transaction.create({
      data: {
        userId: id,
        type: "ADMIN_CREDIT",
        amount: Math.abs(delta),
        balanceBefore: before,
        balanceAfter: after,
        description: `${delta >= 0 ? "+" : "-"}₹${Math.abs(delta).toFixed(2)} • ${note}`,
      },
    });
    return { ok: true as const, balance: after };
  });

  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 404 });
  return NextResponse.json(res);
}
