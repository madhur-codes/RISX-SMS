import crypto from "crypto";
import { prisma } from "./prisma";
import { hashPassword } from "./auth";

const RESET_TTL_MS = 1000 * 60 * 30; // 30 minutes

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function buildResetUrl(origin: string, rawToken: string): string {
  const base = (origin || process.env.NEXT_PUBLIC_CANONICAL_URL || "https://risxsms.vercel.app").replace(
    /\/+$/,
    ""
  );
  return `${base}/reset-password?token=${encodeURIComponent(rawToken)}`;
}

export async function createPasswordResetToken(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + RESET_TTL_MS);

  await prisma.$transaction(async (tx) => {
    await tx.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: new Date() },
    });
    await tx.passwordResetToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    });
  });

  return rawToken;
}

export async function verifyPasswordResetToken(rawToken: string) {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = hashResetToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: { id: true, email: true, name: true },
      },
    },
  });
  if (!record || record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    return null;
  }
  return record;
}

export async function consumePasswordResetToken(
  rawToken: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const record = await verifyPasswordResetToken(rawToken);
  if (!record) {
    return { ok: false, error: "This reset link is invalid or has expired" };
  }

  const passwordHash = await hashPassword(newPassword);

  const claimed = await prisma.$transaction(async (tx) => {
    const res = await tx.passwordResetToken.updateMany({
      where: {
        id: record.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { usedAt: new Date() },
    });
    if (res.count === 0) return false;

    await tx.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    });

    await tx.passwordResetToken.updateMany({
      where: { userId: record.userId, usedAt: null },
      data: { usedAt: new Date() },
    });

    return true;
  });

  if (!claimed) {
    return { ok: false, error: "This reset link has already been used or expired" };
  }

  return { ok: true };
}
