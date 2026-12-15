import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getSystemConfig } from "@/lib/config";
import { round2 } from "@/lib/currency";
import { prisma } from "@/lib/prisma";
import { notifyAdminsNewDeposit } from "@/lib/telegram";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const method = String(body.method || "UPI").toUpperCase();
    const amount = round2(Number(body.amount));
    const referenceCode = String(body.referenceCode || "").trim();

    if (!["UPI", "CRYPTO"].includes(method)) {
      return NextResponse.json({ error: "Unsupported payment method" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount < 20 || amount > 50000) {
      return NextResponse.json(
        { error: "Amount must be between ₹20 and ₹50,000" },
        { status: 400 }
      );
    }
    if (!referenceCode || referenceCode.length < 4) {
      return NextResponse.json(
        { error: "Please enter your payment UTR / Transaction ID reference" },
        { status: 400 }
      );
    }

    const { findDuplicateDepositReference } = await import("@/lib/deposit");
    const existingRef = await findDuplicateDepositReference(referenceCode);
    if (existingRef) {
      return NextResponse.json(
        {
          error:
            existingRef.status === "APPROVED"
              ? "This UTR / Transaction ID has already been credited"
              : "A deposit request with this UTR / Transaction ID is already pending review",
        },
        { status: 409 }
      );
    }

    const cfg = await getSystemConfig();
    const feeAmount =
      method === "CRYPTO" ? round2(amount * (cfg.cryptoFeePercent / 100)) : 0;

    const deposit = await prisma.depositRequest.create({
      data: {
        userId: user.id,
        method,
        amount,
        feeAmount,
        referenceCode,
        status: "PENDING",
      },
    });

    await notifyAdminsNewDeposit({
      depositId: deposit.id,
      method: deposit.method,
      amount: deposit.amount,
      feeAmount: deposit.feeAmount,
      referenceCode: deposit.referenceCode,
      userName: user.name,
      userEmail: user.email,
      userTelegramUsername: user.telegramUsername,
    }).catch(() => {});

    return NextResponse.json({ deposit }, { status: 201 });
  } catch (err) {
    console.error("Deposit submit error:", err);
    return NextResponse.json({ error: "Failed to submit deposit request" }, { status: 500 });
  }
}
