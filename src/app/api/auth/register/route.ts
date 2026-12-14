import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateApiKey,
  generateReferralCode,
  hashPassword,
  setSessionCookie,
} from "@/lib/auth";
import { verifyAndConsumeSignupOtp } from "@/lib/signup-otp";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const otp = String(body.otp || "").trim();
    const telegramUsername = body.telegramUsername
      ? String(body.telegramUsername).trim()
      : null;
    const refCode = body.referralCode
      ? String(body.referralCode).trim().toUpperCase()
      : null;

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Full name must be at least 2 characters" }, { status: 400 });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const otpCheck = await verifyAndConsumeSignupOtp(email, otp);
    if (!otpCheck.ok) {
      return NextResponse.json({ error: otpCheck.error }, { status: 400 });
    }

    let referredById: string | null = null;
    if (refCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: refCode },
        select: { id: true },
      });
      if (referrer) referredById = referrer.id;
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        telegramUsername,
        referredById,
        apiKey: generateApiKey(),
        referralCode: generateReferralCode(),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        balance: true,
        currency: true,
      },
    });

    await setSessionCookie(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
