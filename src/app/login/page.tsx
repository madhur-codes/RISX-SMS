"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowLeft, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      showToast("Welcome back!", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while logging in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo href="/" />
          <h1 className="text-2xl font-extrabold pt-2">Sign in to your account</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Access virtual numbers, live OTPs, and API keys
          </p>
        </div>

        <div className="risx-card p-6 sm:p-7 space-y-5">
          {error && (
            <div
              className="p-3 rounded-lg text-sm font-medium border"
              style={{
                backgroundColor: "color-mix(in srgb, var(--red) 12%, transparent)",
                borderColor: "var(--red)",
                color: "var(--red)",
              }}
            >
              {error}
            </div>
          )}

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
                className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none focus:ring-2"
                style={{
                  backgroundColor: "var(--card-2)",
                  borderColor: "var(--border)",
                  color: "var(--fg)",
                }}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold hover:underline"
                  style={{ color: "var(--primary)" }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm outline-none focus:ring-2"
                  style={{
                    backgroundColor: "var(--card-2)",
                    borderColor: "var(--border)",
                    color: "var(--fg)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full risx-btn-primary py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {loading ? "Signing in..." : "Log In"}
            </button>
          </form>

          <div
            className="p-3 rounded-xl border text-xs space-y-1.5"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)" }}
          >
            <div className="font-semibold" style={{ color: "var(--muted)" }}>
              Quick Demo Credentials (Seeded):
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail("risx@risxsms.pro");
                  setPassword("Risx@123456");
                }}
                className="px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer hover:opacity-80"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                Fill Demo User
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@risxsms.pro");
                  setPassword("Admin@123456");
                }}
                className="px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer hover:opacity-80"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                Fill Admin
              </button>
            </div>
          </div>

          <div className="text-center text-sm" style={{ color: "var(--muted)" }}>
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-semibold hover:underline" style={{ color: "var(--primary)" }}>
              Sign up free
            </Link>
          </div>
        </div>

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
            style={{ color: "var(--muted)" }}
          >
            <ArrowLeft className="w-4 h-4" /> Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
