"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowLeft, LogIn, Sun, Moon } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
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
      showToast("Signed in", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while logging in");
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
            <h1 className="text-2xl font-medium tracking-[-0.02em]">Sign in to RISX-SMS</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              Access virtual numbers, live OTPs, and API keys
            </p>
          </div>

          <div className="risx-panel p-6 space-y-5">
            {error && (
              <div
                className="p-3 rounded-lg text-sm border"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--red) 10%, transparent)",
                  borderColor: "var(--red)",
                  color: "var(--red)",
                }}
              >
                {error}
              </div>
            )}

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
                  style={{
                    backgroundColor: "var(--card-2)",
                    borderColor: "var(--border)",
                    color: "var(--fg)",
                  }}
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium hover:underline"
                    style={{ color: "var(--primary)" }}
                  >
                    Forgot password
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type={showPw ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 h-10 pr-10 rounded-lg border text-sm outline-none"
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
                    {showPw ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full risx-btn-primary h-10 rounded-lg font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" strokeWidth={1.5} />
                {loading ? "Signing in" : "Log in"}
              </button>
            </form>

            <div className="text-center text-sm pt-1" style={{ color: "var(--fg-2)" }}>
              No account yet?{" "}
              <Link href="/register" className="font-medium hover:underline" style={{ color: "var(--primary)" }}>
                Sign up free
              </Link>
            </div>
          </div>

          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm hover:underline"
              style={{ color: "var(--muted)" }}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Back to homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
