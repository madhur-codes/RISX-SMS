import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildResetUrl, createPasswordResetToken } from "@/lib/password-reset";
import { sendTelegramPasswordReset } from "@/lib/telegram";

function generateTempPassword(): string {
  const raw = crypto.randomBytes(9).toString("base64url");
  return `Risx@${raw.slice(0, 8)}`;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getSessionUser();
  if (!admin || admin.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const mode = body.mode === "link" ? "link" : "temp_password";

  const target = await prisma.user.findUnique({
    where: { id },
    select: { id: true, name: true, email: true, telegramId: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (mode === "link") {
    const rawToken = await createPasswordResetToken(target.id);
    const resetUrl = buildResetUrl(request.nextUrl.origin, rawToken);
    const sentViaTelegram = await sendTelegramPasswordReset({
      telegramId: target.telegramId,
      name: target.name,
      resetUrl,
    });
    return NextResponse.json({
      ok: true,
      mode: "link",
      resetUrl,
      sentViaTelegram,
      userEmail: target.email,
    });
  }

  const customPw = typeof body.password === "string" ? body.password.trim() : "";
  if (customPw && customPw.length < 6) {
    return NextResponse.json(
      { error: "Temporary password must be at least 6 characters" },
      { status: 400 }
    );
  }

  const temporaryPassword = customPw || generateTempPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: { passwordHash },
    });
    await tx.passwordResetToken.updateMany({
      where: { userId: target.id, usedAt: null },
      data: { usedAt: new Date() },
    });
  });

  return NextResponse.json({
    ok: true,
    mode: "temp_password",
    temporaryPassword,
    userEmail: target.email,
  });
}
