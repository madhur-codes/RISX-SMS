import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { round2 } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Please enter a gift code" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const gift = await tx.giftCode.findUnique({ where: { code } });
      if (!gift || !gift.active) {
        return { ok: false as const, error: "Invalid or inactive gift code", status: 404 };
      }
      if (gift.expiresAt && gift.expiresAt.getTime() < Date.now()) {
        return { ok: false as const, error: "This gift code has expired", status: 400 };
      }
      if (gift.usedCount >= gift.maxUses) {
        return { ok: false as const, error: "Gift code usage limit reached", status: 400 };
      }

      const already = await tx.giftRedemption.findUnique({
        where: { giftCodeId_userId: { giftCodeId: gift.id, userId: user.id } },
      });
      if (already) {
        return { ok: false as const, error: "You have already redeemed this gift code", status: 409 };
      }

      const updatedGift = await tx.giftCode.updateMany({
        where: { id: gift.id, usedCount: { lt: gift.maxUses } },
        data: { usedCount: { increment: 1 } },
      });
      if (updatedGift.count === 0) {
        return { ok: false as const, error: "Gift code usage limit reached", status: 400 };
      }

      await tx.giftRedemption.create({
        data: { giftCodeId: gift.id, userId: user.id },
      });

      const currentUser = await tx.user.findUnique({
        where: { id: user.id },
        select: { balance: true },
      });
      const before = round2(currentUser?.balance ?? 0);
      const after = round2(before + gift.amount);

      await tx.user.update({
        where: { id: user.id },
        data: { balance: after },
      });

      await tx.transaction.create({
        data: {
          userId: user.id,
          type: "BONUS",
          amount: gift.amount,
          balanceBefore: before,
          balanceAfter: after,
          description: `Gift code redeemed: ${gift.code}`,
          referenceId: gift.id,
        },
      });

      return { ok: true as const, amount: gift.amount, balance: after };
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error("Gift code error:", err);
    return NextResponse.json({ error: "Failed to redeem gift code" }, { status: 500 });
  }
}
