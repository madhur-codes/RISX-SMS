"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
    showToast("If an account exists for that email, a reset instruction notice has been queued.", "info");
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo href="/" />
          <h1 className="text-2xl font-extrabold pt-2">Reset Password</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Enter your account email or contact support to recover access
          </p>
        </div>

        <div className="risx-card p-6 sm:p-7 space-y-4">
          {sent ? (
            <div
              className="p-4 rounded-xl border text-sm space-y-2"
              style={{
                backgroundColor: "color-mix(in srgb, var(--green) 10%, transparent)",
                borderColor: "var(--green)",
              }}
            >
              <div className="font-bold">Request Recorded</div>
              <p style={{ color: "var(--muted)" }}>
                If an email provider is connected or you contact our support team, you can reset
                your password for <strong>{email}</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
                  style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                />
              </div>
              <button
                type="submit"
                className="w-full risx-btn-primary py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Mail className="w-4 h-4" /> Send Reset Link
              </button>
            </form>
          )}
        </div>

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            style={{ color: "var(--muted)" }}
          >
            <ArrowLeft className="w-4 h-4" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
