import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, verifyPassword } from "@/lib/auth";

import {
  checkSlidingWindowLimit,
  clearSlidingWindowLimit,
  getClientIp,
  recordSlidingWindowHit,
} from "@/lib/rate-limit";

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 8;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const clientIp = getClientIp(request);
    const rateKey = `login:${clientIp}:${email}`;
    const limitCheck = checkSlidingWindowLimit(rateKey, LOGIN_MAX_ATTEMPTS, LOGIN_WINDOW_MS);
    if (!limitCheck.allowed) {
      return NextResponse.json(
        { error: `Too many failed attempts. Try again in ${limitCheck.retryAfterSeconds}s` },
        { status: 429, headers: { "Retry-After": String(limitCheck.retryAfterSeconds) } }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      recordSlidingWindowHit(rateKey, LOGIN_WINDOW_MS);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      recordSlidingWindowHit(rateKey, LOGIN_WINDOW_MS);
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    clearSlidingWindowLimit(rateKey);

    await setSessionCookie(user.id);
    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        currency: user.currency,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
