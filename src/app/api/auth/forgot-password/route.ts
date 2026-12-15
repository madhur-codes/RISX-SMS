import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSystemConfig } from "@/lib/config";
import { buildResetUrl, createPasswordResetToken } from "@/lib/password-reset";
import { sendPasswordResetEmail } from "@/lib/email";
import { sendTelegramPasswordReset } from "@/lib/telegram";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawIdentifier = String(body.email || "").trim();
    if (!rawIdentifier) {
      return NextResponse.json({ error: "Please enter your email address" }, { status: 400 });
    }

    const email = rawIdentifier.toLowerCase();
    const tgHandle = rawIdentifier.startsWith("@")
      ? rawIdentifier
      : `@${rawIdentifier}`;

    const user = await prisma.user.findFirst({
      where: rawIdentifier.includes("@") && rawIdentifier.includes(".")
        ? { email }
        : {
            OR: [
              { email },
              { telegramUsername: tgHandle },
              { telegramId: rawIdentifier },
            ],
          },
      select: {
        id: true,
        name: true,
        email: true,
        telegramId: true,
      },
    });

    if (user) {
      const cooldownCutoff = new Date(Date.now() - 45 * 1000);
      const recentToken = await prisma.passwordResetToken.findFirst({
        where: {
          userId: user.id,
          usedAt: null,
          createdAt: { gt: cooldownCutoff },
        },
        select: { id: true },
      });

      if (!recentToken) {
        const [rawToken, cfg] = await Promise.all([
          createPasswordResetToken(user.id),
          getSystemConfig(),
        ]);
        const resetUrl = buildResetUrl(request.nextUrl.origin, rawToken);

      await Promise.allSettled([
        !user.email.endsWith("@telegram.local")
          ? sendPasswordResetEmail({
              to: user.email,
              name: user.name,
              resetUrl,
              siteName: cfg.siteName,
            })
          : Promise.resolve(),
        sendTelegramPasswordReset({
          telegramId: user.telegramId,
          name: user.name,
          resetUrl,
        }),
      ]);
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        "If an account matches those details, a 30-minute reset link has been sent to its email and/or linked Telegram bot.",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Unable to process reset request" }, { status: 500 });
  }
}
