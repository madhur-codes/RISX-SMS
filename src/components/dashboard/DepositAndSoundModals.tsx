"use client";

import { useState } from "react";
import { X, Copy, Volume2, Wallet, Check } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { useToast } from "@/components/ToastProvider";
import type { DashboardUser, PublicConfig } from "./types";

const PRESETS = [50, 100, 250, 500, 1000];

export function DepositModal({
  open,
  onClose,
  user,
  config,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  user: DashboardUser;
  config: PublicConfig;
  onSubmitted: () => void;
}) {
  const { showToast } = useToast();
  const [method, setMethod] = useState<"UPI" | "CRYPTO">("UPI");
  const [amount, setAmount] = useState<number>(100);
  const [referenceCode, setReferenceCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const fee = method === "CRYPTO" ? Math.round(amount * config.cryptoFeePercent) / 100 : 0;
  const totalPayable = amount + fee;
  const targetAddress = method === "UPI" ? config.upiId : config.cryptoAddress;

  async function copyAddr() {
    await navigator.clipboard.writeText(targetAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    showToast("Payment address copied", "success");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, amount, referenceCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to submit deposit", "error");
        return;
      }
      showToast("Deposit request submitted for approval", "success");
      setReferenceCode("");
      onSubmitted();
      onClose();
    } catch {
      showToast("Network error submitting deposit", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="risx-panel w-full max-w-lg p-6 space-y-5 max-h-[90vh] overflow-y-auto" style={{ boxShadow: "var(--shadow-float)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
            <h2 className="text-base font-medium">Add funds</h2>
          </div>
          <button onClick={onClose} className="opacity-60 hover:opacity-100 cursor-pointer" aria-label="Close">
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="risx-card-2 p-3.5 flex items-center justify-between text-sm">
          <span style={{ color: "var(--muted)" }}>Current balance</span>
          <span className="font-mono font-medium num" style={{ color: "var(--green)" }}>
            {formatMoney(user.balance, user.currency)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setMethod("UPI")}
            className="p-3.5 rounded-lg border text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: method === "UPI" ? "var(--card-2)" : "var(--card)",
              borderColor: method === "UPI" ? "var(--primary)" : "var(--border)",
            }}
          >
            <div className="font-medium text-sm">UPI transfer</div>
            <div className="text-xs mt-0.5 num" style={{ color: "var(--muted)" }}>
              Min ₹20 · Max ₹50,000 · 0% fee
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMethod("CRYPTO")}
            className="p-3.5 rounded-lg border text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: method === "CRYPTO" ? "var(--card-2)" : "var(--card)",
              borderColor: method === "CRYPTO" ? "var(--primary)" : "var(--border)",
            }}
          >
            <div className="font-medium text-sm">Crypto (USDT)</div>
            <div className="text-xs mt-0.5 num" style={{ color: "var(--muted)" }}>
              {config.cryptoFeePercent}% processing fee
            </div>
          </button>
        </div>

        <div className="risx-card-2 p-3.5 space-y-2">
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {method === "UPI" ? "Send UPI payment to" : "Send USDT (TRC20) to"}
          </div>
          <div className="flex items-center justify-between gap-2">
            <code className="text-sm font-mono truncate" style={{ color: "var(--accent-text)" }}>
              {targetAddress}
            </code>
            <button
              type="button"
              onClick={copyAddr}
              className="px-2.5 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 hover:bg-[var(--card-hover)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
              ) : (
                <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
              )}
              Copy
            </button>
          </div>
          {method === "UPI" && config.upiNote && (
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              {config.upiNote}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Amount (INR)
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(p)}
                  className="px-3 h-8 rounded-lg border text-xs font-mono num cursor-pointer transition-colors"
                  style={{
                    backgroundColor: amount === p ? "var(--primary)" : "var(--card-2)",
                    borderColor: amount === p ? "var(--primary)" : "var(--border)",
                    color: amount === p ? "#ffffff" : "var(--fg)",
                  }}
                >
                  ₹{p}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={20}
              max={50000}
              step="1"
              required
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono num outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              {method === "UPI" ? "UTR / reference number" : "Transaction hash (TXID)"}
            </label>
            <input
              type="text"
              required
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder={method === "UPI" ? "434219876543" : "Paste TRC20 TXID"}
              className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full risx-btn-primary h-10 rounded-lg font-medium text-sm cursor-pointer num"
          >
            {loading
              ? "Submitting"
              : `Submit ₹${totalPayable.toFixed(2)} deposit request`}
          </button>
        </form>
      </div>
    </div>
  );
}

export function SoundModal({
  open,
  onClose,
  soundOnCode,
  soundOnNumber,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  soundOnCode: boolean;
  soundOnNumber: boolean;
  onChange: (field: "soundOnCode" | "soundOnNumber", val: boolean) => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="risx-panel w-full max-w-sm p-6 space-y-4" style={{ boxShadow: "var(--shadow-float)" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium text-base">
            <Volume2 className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
            Sound notifications
          </div>
          <button onClick={onClose} className="opacity-60 hover:opacity-100 cursor-pointer" aria-label="Close">
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-2.5">
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm">Play sound when OTP arrives</span>
            <input
              type="checkbox"
              checked={soundOnCode}
              onChange={(e) => onChange("soundOnCode", e.target.checked)}
            />
          </label>
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm">Play sound when number is assigned</span>
            <input
              type="checkbox"
              checked={soundOnNumber}
              onChange={(e) => onChange("soundOnNumber", e.target.checked)}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
