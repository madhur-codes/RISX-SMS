"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, ArrowLeft, UserPlus, Sun, Moon, MailCheck, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RouteLoadingScreen } from "@/components/LoadingScreen";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [step, setStep] = useState<"details" | "otp">("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [telegramUsername, setTelegramUsername] = useState("");
  const [referralCode, setReferralCode] = useState(searchParams.get("ref") || "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accepted, setAccepted] = useState(true);
  const [showPw, setShowPw] = useState(false);

  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function requestOtp() {
    setError("");
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (!accepted) {
      setError("Please accept the Terms of Service and Privacy Policy");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch("/api/auth/register/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (typeof data.retryAfterSeconds === "number") {
          setCooldown(data.retryAfterSeconds);
        }
        setError(data.error || "Unable to send verification code");
        return;
      }
      setCooldown(typeof data.cooldownSeconds === "number" ? data.cooldownSeconds : 45);
      setStep("otp");
      showToast("Verification code sent to your email", "success");
    } catch {
      setError("Network error while sending verification code");
    } finally {
      setSendingOtp(false);
    }
  }

  async function onSendOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    await requestOtp();
  }

  async function onVerifySubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (otp.trim().length !== 6) {
      setError("Please enter the 6-digit verification code");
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
          otp: otp.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      showToast("Account created", "success");
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while creating account");
    } finally {
      setLoading(false);
    }
  }

  return (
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

      {step === "details" ? (
        <form onSubmit={onSendOtpSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Full name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Mercer"
              className="w-full px-3.5 h-10 rounded-lg border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Telegram (optional)
              </label>
              <input
                type="text"
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder="@username"
                className="w-full px-3.5 h-10 rounded-lg border text-sm outline-none"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Referral code
              </label>
              <input
                type="text"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value)}
                placeholder="Optional"
                className="w-full px-3.5 h-10 rounded-lg border text-sm outline-none"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Password
            </label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 h-10 pr-10 rounded-lg border text-sm outline-none"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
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

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Confirm password
            </label>
            <input
              type={showPw ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full px-3.5 h-10 rounded-lg border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs cursor-pointer" style={{ color: "var(--fg-2)" }}>
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" className="underline" style={{ color: "var(--primary)" }}>
                Terms of service
              </Link>{" "}
              and{" "}
              <Link href="/privacy-policy" className="underline" style={{ color: "var(--primary)" }}>
                Privacy policy
              </Link>
            </span>
          </label>

          <button
            type="submit"
            disabled={sendingOtp}
            className="w-full risx-btn-primary h-10 rounded-lg font-medium text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <UserPlus className="w-4 h-4" strokeWidth={1.5} />
            {sendingOtp ? "Sending verification code..." : "Continue & verify email"}
          </button>
        </form>
      ) : (
        <form onSubmit={onVerifySubmit} className="space-y-4">
          <div
            className="p-3.5 rounded-lg border flex items-start gap-2.5 text-xs"
            style={{
              backgroundColor: "var(--card-2)",
              borderColor: "var(--border)",
              color: "var(--fg-2)",
            }}
          >
            <MailCheck className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
            <div className="space-y-1">
              <div>
                Enter the 6-digit code sent to <strong style={{ color: "var(--fg)" }}>{email.trim()}</strong>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("details");
                  setOtp("");
                  setError("");
                }}
                className="underline cursor-pointer"
                style={{ color: "var(--primary)" }}
              >
                Change email or details
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Email verification code (OTP)
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              className="w-full px-3.5 h-11 rounded-lg border text-center text-lg font-mono tracking-[0.35em] outline-none focus:border-[var(--primary)]"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full risx-btn-primary h-10 rounded-lg font-medium text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
            {loading ? "Verifying & creating account..." : "Verify & create account"}
          </button>

          <div className="flex items-center justify-between text-xs pt-1" style={{ color: "var(--muted)" }}>
            <span>Code expires in 10 minutes</span>
            <button
              type="button"
              disabled={sendingOtp || cooldown > 0}
              onClick={requestOtp}
              className="font-medium hover:underline cursor-pointer disabled:opacity-50"
              style={{ color: "var(--primary)" }}
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : sendingOtp ? "Sending..." : "Resend code"}
            </button>
          </div>
        </form>
      )}

      <div className="text-center text-sm" style={{ color: "var(--fg-2)" }}>
        Already have an account?{" "}
        <Link href="/login" className="font-medium hover:underline" style={{ color: "var(--primary)" }}>
          Log in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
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
            <h1 className="text-2xl font-medium tracking-[-0.02em]">Create your account</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              Start receiving virtual OTPs via dashboard, Telegram, or API
            </p>
          </div>

          <Suspense
            fallback={
              <RouteLoadingScreen
                compact
                title="Preparing registration"
                subtitle="Initializing email OTP verification"
              />
            }
          >
            <RegisterForm />
          </Suspense>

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
