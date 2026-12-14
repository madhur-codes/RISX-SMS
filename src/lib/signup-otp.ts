import crypto from "crypto";
import { prisma } from "./prisma";

const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes
const OTP_COOLDOWN_MS = 1000 * 45; // 45 seconds
const MAX_OTP_ATTEMPTS = 5;

function hashOtpCode(email: string, code: string): string {
  const secret = process.env.AUTH_SECRET || "risxsms-dev-otp-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export async function createSignupOtp(email: string): Promise<
  | { ok: true; otp: string; id: string }
  | { ok: false; error: string; retryAfterSeconds?: number }
> {
  const normalized = email.trim().toLowerCase();
  const now = new Date();

  const recent = await prisma.emailOtp.findFirst({
    where: {
      email: normalized,
      usedAt: null,
      createdAt: { gt: new Date(now.getTime() - OTP_COOLDOWN_MS) },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recent) {
    const elapsedMs = now.getTime() - recent.createdAt.getTime();
    const retryAfterSeconds = Math.max(1, Math.ceil((OTP_COOLDOWN_MS - elapsedMs) / 1000));
    return {
      ok: false,
      error: `Please wait ${retryAfterSeconds}s before requesting another code`,
      retryAfterSeconds,
    };
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const codeHash = hashOtpCode(normalized, otp);
  const expiresAt = new Date(now.getTime() + OTP_TTL_MS);

  const created = await prisma.$transaction(async (tx) => {
    await tx.emailOtp.updateMany({
      where: { email: normalized, usedAt: null },
      data: { usedAt: now },
    });

    return tx.emailOtp.create({
      data: { email: normalized, codeHash, expiresAt },
      select: { id: true },
    });
  });

  return { ok: true, otp, id: created.id };
}

export async function invalidateSignupOtp(id: string): Promise<void> {
  await prisma.emailOtp
    .updateMany({
      where: { id, usedAt: null },
      data: { usedAt: new Date() },
    })
    .catch(() => {});
}

export async function verifyAndConsumeSignupOtp(
  email: string,
  rawCode: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const normalized = email.trim().toLowerCase();
  const code = rawCode.trim();

  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "Please enter a valid 6-digit verification code" };
  }

  const now = new Date();
  const record = await prisma.emailOtp.findFirst({
    where: {
      email: normalized,
      usedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!record) {
    return { ok: false, error: "Verification code expired or not found. Please request a new one" };
  }

  if (record.attempts >= MAX_OTP_ATTEMPTS) {
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: { usedAt: now },
    });
    return { ok: false, error: "Too many incorrect attempts. Please request a new code" };
  }

  const expectedHash = hashOtpCode(normalized, code);
  const actualBuf = Buffer.from(record.codeHash, "hex");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  const matches =
    actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

  if (!matches) {
    const nextAttempts = record.attempts + 1;
    await prisma.emailOtp.update({
      where: { id: record.id },
      data: {
        attempts: nextAttempts,
        ...(nextAttempts >= MAX_OTP_ATTEMPTS ? { usedAt: now } : {}),
      },
    });
    return {
      ok: false,
      error:
        nextAttempts >= MAX_OTP_ATTEMPTS
          ? "Too many incorrect attempts. Please request a new code"
          : "Incorrect verification code",
    };
  }

  const consumed = await prisma.emailOtp.updateMany({
    where: {
      id: record.id,
      usedAt: null,
      expiresAt: { gt: now },
      attempts: { lt: MAX_OTP_ATTEMPTS },
    },
    data: { usedAt: now },
  });

  if (consumed.count !== 1) {
    return { ok: false, error: "Verification code was already used. Please request a new one" };
  }

  return { ok: true };
}
