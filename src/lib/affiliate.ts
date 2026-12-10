import { Prisma } from "@prisma/client";
import { round2 } from "./currency";

export interface DepositCommissionResult {
  referrerId: string;
  referrerTelegramId: string | null;
  refereeName: string;
  ratePercent: number;
  commissionAmount: number;
  newReferrerBalance: number;
}

/**
 * Credits a referral commission (default 20%) to the user's referrer when a deposit is approved.
 * Must run inside the same Prisma transaction as the deposit approval so payouts are atomic and idempotent.
 */
export async function awardDepositReferralCommission(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    depositId: string;
    depositAmount: number;
    method: string;
    ratePercent: number;
  }
): Promise<DepositCommissionResult | null> {
  if (params.ratePercent <= 0 || params.depositAmount <= 0) return null;

  const existing = await tx.commission.findUnique({
    where: { depositId: params.depositId },
    select: { id: true },
  });
  if (existing) return null;

  const referee = await tx.user.findUnique({
    where: { id: params.userId },
    select: { id: true, name: true, referredById: true },
  });
  if (!referee?.referredById || referee.referredById === referee.id) return null;

  const commissionAmount = round2(params.depositAmount * (params.ratePercent / 100));
  if (commissionAmount <= 0) return null;

  const referrer = await tx.user.findUnique({
    where: { id: referee.referredById },
    select: { id: true, balance: true, telegramId: true },
  });
  if (!referrer) return null;

  const balanceBefore = round2(referrer.balance);
  const balanceAfter = round2(balanceBefore + commissionAmount);

  await tx.user.update({
    where: { id: referrer.id },
    data: { balance: balanceAfter },
  });

  await tx.commission.create({
    data: {
      referrerId: referrer.id,
      refereeId: referee.id,
      depositId: params.depositId,
      serviceCode: `${params.method} DEPOSIT`,
      orderAmount: params.depositAmount,
      ratePercent: params.ratePercent,
      commissionAmount,
    },
  });

  await tx.transaction.create({
    data: {
      userId: referrer.id,
      type: "COMMISSION",
      amount: commissionAmount,
      balanceBefore,
      balanceAfter,
      description: `Referral ${params.ratePercent}% bonus on ${params.method} deposit`,
      referenceId: params.depositId,
    },
  });

  return {
    referrerId: referrer.id,
    referrerTelegramId: referrer.telegramId,
    refereeName: referee.name,
    ratePercent: params.ratePercent,
    commissionAmount,
    newReferrerBalance: balanceAfter,
  };
}
