import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { round2 } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const action = String(body.action || "").toUpperCase();
  const adminNote = body.adminNote ? String(body.adminNote).trim() : null;

  if (!["APPROVE", "REJECT"].includes(action)) {
    return NextResponse.json({ error: "Action must be APPROVE or REJECT" }, { status: 400 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const dep = await tx.depositRequest.findUnique({ where: { id } });
    if (!dep) return { ok: false as const, error: "Deposit request not found", status: 404 };
    if (dep.status !== "PENDING") {
      return { ok: false as const, error: "Deposit request already processed", status: 409 };
    }

    const claimed = await tx.depositRequest.updateMany({
      where: { id, status: "PENDING" },
      data: {
        status: action === "APPROVE" ? "APPROVED" : "REJECTED",
        adminNote,
        reviewedAt: new Date(),
      },
    });
    if (claimed.count === 0) {
      return { ok: false as const, error: "Deposit request already processed", status: 409 };
    }

    if (action === "APPROVE") {
      const target = await tx.user.findUnique({
        where: { id: dep.userId },
        select: { balance: true },
      });
      const before = round2(target?.balance ?? 0);
      const after = round2(before + dep.amount);
      await tx.user.update({
        where: { id: dep.userId },
        data: { balance: after },
      });
      await tx.transaction.create({
        data: {
          userId: dep.userId,
          type: "DEPOSIT",
          amount: dep.amount,
          balanceBefore: before,
          balanceAfter: after,
          description: `${dep.method} deposit approved (${dep.referenceCode})`,
          referenceId: dep.id,
        },
      });
    }

    return { ok: true as const };
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true });
}
