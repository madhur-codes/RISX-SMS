"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  Sun,
  XCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RouteLoadingScreen } from "@/components/LoadingScreen";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const token = searchParams.get("token")?.trim() || "";

  const [checking, setChecking] = useState(Boolean(token));
  const [valid, setValid] = useState(false);
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) return;
    let active = true;

    fetch(`/api/auth/reset-password?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!active) return;
        const json = await res.json();
        if (res.ok && json.valid) {
          setValid(true);
          setAccountEmail(json.email || null);
        } else {
          setValid(false);
        }
      })
      .catch(() => {
        if (active) setValid(false);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to reset password");
        return;
      }
      setDone(true);
      showToast("Password updated", "success");
      setTimeout(() => {
        router.push("/login");
      }, 1600);
    } catch {
      setError("Network error while resetting password");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="risx-panel p-6 sm:p-8 text-center text-sm" style={{ color: "var(--fg-2)" }}>
        Verifying reset link...
      </div>
    );
  }

  if (!valid) {
    return (
      <div className="risx-panel p-6 sm:p-8 space-y-4">
        <div
          className="p-4 rounded-lg border flex items-start gap-3 text-sm"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.08)",
            borderColor: "rgba(239, 68, 68, 0.25)",
            color: "var(--red)",
          }}
        >
          <XCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>
            This password reset link is invalid or has expired. Reset links expire after 30 minutes
            and can only be used once.
          </span>
        </div>
        <div className="flex items-center justify-between pt-1 text-sm">
          <Link href="/forgot-password" style={{ color: "var(--primary)" }} className="hover:underline font-medium">
            Request a new reset link
          </Link>
          <Link href="/login" style={{ color: "var(--fg-2)" }} className="hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="risx-panel p-6 sm:p-8 space-y-4">
        <div
          className="p-4 rounded-lg border flex items-start gap-3 text-sm"
          style={{
            backgroundColor: "rgba(34, 197, 94, 0.08)",
            borderColor: "rgba(34, 197, 94, 0.25)",
            color: "var(--green)",
          }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>Your password has been updated. Redirecting you to sign in...</span>
        </div>
        <Link
          href="/login"
          className="inline-flex items-center justify-center w-full h-10 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="risx-panel p-6 sm:p-8 space-y-5">
      {accountEmail && (
        <div
          className="px-3.5 py-2 rounded-lg border text-xs font-mono"
          style={{
            backgroundColor: "var(--card-2)",
            borderColor: "var(--border)",
            color: "var(--fg-2)",
          }}
        >
          Resetting password for {accountEmail}
        </div>
      )}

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
          <label className="text-sm font-medium block">New password</label>
          <div className="relative">
            <Lock
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
              style={{ color: "var(--muted)" }}
            />
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full h-10 pl-10 pr-10 rounded-lg border text-sm outline-none focus:border-[var(--primary)] transition-colors"
              style={{
                backgroundColor: "var(--card-2)",
                borderColor: "var(--border)",
                color: "var(--fg)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: "var(--muted)" }}
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              {showPw ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium block">Confirm new password</label>
          <div className="relative">
            <Lock
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
              style={{ color: "var(--muted)" }}
            />
            <input
              type={showConfirmPw ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              className="w-full h-10 pl-10 pr-10 rounded-lg border text-sm outline-none focus:border-[var(--primary)] transition-colors"
              style={{
                backgroundColor: "var(--card-2)",
                borderColor: "var(--border)",
                color: "var(--fg)",
              }}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              style={{ color: "var(--muted)" }}
              aria-label={showConfirmPw ? "Hide confirm password" : "Show confirm password"}
            >
              {showConfirmPw ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full h-10 rounded-lg text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
          style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
        >
          <KeyRound className="w-4 h-4" strokeWidth={1.5} />
          {submitting ? "Updating password..." : "Update password"}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  const { theme, toggleTheme } = useTheme();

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
            <h1 className="text-2xl font-medium tracking-[-0.02em]">Choose a new password</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              Set a strong password you will remember for your RISX-SMS account
            </p>
          </div>

          <Suspense
            fallback={
              <RouteLoadingScreen
                compact
                title="Verifying reset token"
                subtitle="Checking your password reset link"
              />
            }
          >
            <ResetPasswordForm />
          </Suspense>

          <div>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-sm hover:underline"
              style={{ color: "var(--muted)" }}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} /> Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
