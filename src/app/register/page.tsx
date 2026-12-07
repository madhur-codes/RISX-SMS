"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowLeft, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [referralCode, setReferralCode] = useState(searchParams.get("ref") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!accepted) {
      setError("Please accept the Terms of Service and Privacy Policy");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          telegramUsername,
          referralCode,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      showToast("Account created! Welcome to RISX-SMS.", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating account");
    } finally {
      setLoading(false);
    }
  }

  return (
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
            Full Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Mercer"
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
        </div>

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
              Telegram (Optional)
            </label>
            <input
              type="text"
              value={telegramUsername}
              onChange={(e) => setTelegramUsername(e.target.value)}
              placeholder="@username"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
              Referral Code
            </label>
            <input
              type="text"
              value={referralCode}
              onChange={(e) => setReferralCode(e.target.value)}
              placeholder="Optional"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
            Password
          </label>
          <div className="relative">
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3.5 py-2.5 pr-10 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100 cursor-pointer"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
            Confirm Password
          </label>
          <input
            type={showPw ? "text" : "password"}
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat password"
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs cursor-pointer" style={{ color: "var(--muted)" }}>
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-0.5 rounded"
          />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="underline" style={{ color: "var(--primary)" }}>
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" className="underline" style={{ color: "var(--primary)" }}>
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full risx-btn-primary py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {loading ? "Creating account..." : "Create Free Account"}
        </button>
      </form>

      <div className="text-center text-sm" style={{ color: "var(--muted)" }}>
        Already have an account?{" "}
        <Link href="/login" className="font-semibold hover:underline" style={{ color: "var(--primary)" }}>
          Log in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo href="/" />
          <h1 className="text-2xl font-extrabold pt-2">Create your RISX-SMS account</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Start receiving instant OTPs in under a minute
          </p>
        </div>

        <Suspense fallback={<div className="risx-card p-6 text-center text-sm">Loading...</div>}>
          <RegisterForm />
        </Suspense>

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
