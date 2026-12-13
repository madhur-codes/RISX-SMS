"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, Sun, Moon } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
    showToast("Reset request recorded", "info");
  }

  return (
    <div className="min-h-screen flex flex-col p-6">
      <div className="flex items-center justify-between max-w-5xl w-full mx-auto">
        <BrandLogo href="/" />
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card-2)] transition-colors"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4" strokeWidth={1.5} />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.5} />
          )}
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center py-10">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-medium tracking-[-0.02em]">Reset password</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              Enter your account email or contact support to recover access
            </p>
          </div>

          <div className="risx-panel p-6 space-y-4">
            {sent ? (
              <div
                className="p-4 rounded-lg border text-sm space-y-2"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--green) 10%, transparent)",
                  borderColor: "var(--green)",
                }}
              >
                <div className="font-medium">Request recorded</div>
                <p style={{ color: "var(--fg-2)" }}>
                  Contact support with <strong>{email}</strong> if an email delivery provider is not
                  configured.
                </p>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                    Email address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 h-10 rounded-lg border text-sm outline-none"
                    style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                  />
                </div>
                <button
                  type="submit"
                  className="w-full risx-btn-primary h-10 rounded-lg font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Mail className="w-4 h-4" strokeWidth={1.5} /> Send reset link
                </button>
              </form>
            )}
          </div>

          <div>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm hover:underline"
              style={{ color: "var(--muted)" }}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
