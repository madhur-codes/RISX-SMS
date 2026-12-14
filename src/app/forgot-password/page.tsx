"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle2, Sun, Moon, Send } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";

export default function ForgotPasswordPage() {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to process password reset request");
      } else {
        setMessage(
          json.message ||
            "If an account matches, reset instructions have been sent via email and linked Telegram."
        );
      }
    } catch {
      setError("Network error while sending reset request");
    } finally {
      setLoading(false);
    }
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
            <h1 className="text-2xl font-medium tracking-[-0.02em]">Reset your password</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              Enter your account email or @telegram username to receive a reset link
            </p>
          </div>

          <div className="risx-panel p-6 sm:p-8 space-y-5">
            {message ? (
              <div className="space-y-4">
                <div
                  className="p-4 rounded-lg border flex items-start gap-3 text-sm"
                  style={{
                    backgroundColor: "rgba(34, 197, 94, 0.08)",
                    borderColor: "rgba(34, 197, 94, 0.25)",
                    color: "var(--green)",
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{message}</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  Links expire in 30 minutes and work once. If you do not see an email or Telegram
                  message, check spam or ask an administrator for a temporary password.
                </p>
                <div className="flex items-center justify-between pt-2 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setMessage("");
                      setEmail("");
                    }}
                    className="hover:underline cursor-pointer"
                    style={{ color: "var(--fg-2)" }}
                  >
                    Try another account
                  </button>
                  <Link href="/login" style={{ color: "var(--primary)" }} className="hover:underline font-medium">
                    Back to sign in
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4">
                {error && (
                  <div
                    className="px-3.5 py-2.5 rounded-lg border text-sm"
                    style={{
                      backgroundColor: "rgba(239, 68, 68, 0.08)",
                      borderColor: "rgba(239, 68, 68, 0.25)",
                      color: "var(--red)",
                    }}
                  >
                    {error}
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-sm font-medium block">
                    Email or Telegram username
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                      strokeWidth={1.5}
                      style={{ color: "var(--muted)" }}
                    />
                    <input
                      type="text"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com or @username"
                      className="w-full h-10 pl-10 pr-3.5 rounded-lg border text-sm outline-none focus:border-[var(--primary)] transition-colors"
                      style={{
                        backgroundColor: "var(--card-2)",
                        borderColor: "var(--border)",
                        color: "var(--fg)",
                      }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
                  style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
                >
                  <Send className="w-4 h-4" strokeWidth={1.5} />
                  {loading ? "Sending link..." : "Send reset link"}
                </button>
              </form>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 hover:underline"
              style={{ color: "var(--muted)" }}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Back to sign in
            </Link>
            <Link
              href="/support"
              className="hover:underline"
              style={{ color: "var(--muted)" }}
            >
              Need help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
