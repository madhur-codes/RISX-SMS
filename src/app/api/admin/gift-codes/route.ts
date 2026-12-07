import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();

  if (body.toggleId) {
    const existing = await prisma.giftCode.findUnique({ where: { id: String(body.toggleId) } });
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const updated = await prisma.giftCode.update({
      where: { id: existing.id },
      data: { active: !existing.active },
    });
    return NextResponse.json({ giftCode: updated });
  }

  const code = String(body.code || "").trim().toUpperCase();
  const amount = Number(body.amount);
  const maxUses = Math.max(1, Number(body.maxUses) || 100);

  if (!code || code.length < 3) {
    return NextResponse.json({ error: "Gift code must be at least 3 characters" }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json({ error: "Amount must be positive" }, { status: 400 });
  }

  const giftCode = await prisma.giftCode.create({
    data: { code, amount, maxUses, active: true },
  });

  return NextResponse.json({ giftCode }, { status: 201 });
}
