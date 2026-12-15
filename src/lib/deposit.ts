import { prisma } from "@/lib/prisma";

/**
 * Checks whether a UTR / transaction reference code has already been used
 * by a pending or approved deposit request (case-insensitive).
 */
export async function findDuplicateDepositReference(referenceCode: string) {
  const normalized = referenceCode.trim();
  if (!normalized) return null;

  return prisma.depositRequest.findFirst({
    where: {
      referenceCode: {
        equals: normalized,
        mode: "insensitive",
      },
      status: {
        in: ["PENDING", "APPROVED"],
      },
    },
    select: {
      id: true,
      status: true,
    },
  });
}
