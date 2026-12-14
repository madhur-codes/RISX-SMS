import { NextRequest, NextResponse } from "next/server";
import { consumePasswordResetToken, verifyPasswordResetToken } from "@/lib/password-reset";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  const record = await verifyPasswordResetToken(token);
  if (!record) {
    return NextResponse.json({ valid: false }, { status: 400 });
  }
  return NextResponse.json({
    valid: true,
    email: record.user.email.endsWith("@telegram.local") ? null : record.user.email,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const token = String(body.token || "").trim();
    const password = String(body.password || "");

    if (!token) {
      return NextResponse.json({ error: "Missing reset token" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const res = await consumePasswordResetToken(token, password);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
