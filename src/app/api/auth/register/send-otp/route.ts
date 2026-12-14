import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendSignupOtpEmail } from "@/lib/email";
import { createSignupOtp, invalidateSignupOtp } from "@/lib/signup-otp";
import { getSystemConfig } from "@/lib/config";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Full name must be at least 2 characters" },
        { status: 400 }
      );
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address" },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const created = await createSignupOtp(email);
    if (!created.ok) {
      return NextResponse.json(
        { error: created.error, retryAfterSeconds: created.retryAfterSeconds },
        { status: 429 }
      );
    }

    const cfg = await getSystemConfig().catch(() => null);
    const emailRes = await sendSignupOtpEmail({
      to: email,
      name,
      otp: created.otp,
      siteName: cfg?.siteName,
    });

    if (!emailRes.sent) {
      await invalidateSignupOtp(created.id);
      console.error("Signup OTP email failed:", emailRes.error);
      return NextResponse.json(
        {
          error:
            "Email service could not send the verification code. Please check SMTP configuration or contact support.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Verification code sent to your email",
      cooldownSeconds: 45,
    });
  } catch (err) {
    console.error("Send signup OTP error:", err);
    return NextResponse.json(
      { error: "Unable to send verification code" },
      { status: 500 }
    );
  }
}
