"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X, Copy, Volume2, Wallet, Check, Download, ExternalLink, QrCode } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { buildUpiPaymentUri, generateQrDataUrl } from "@/lib/payment-qr";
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
  const [qrState, setQrState] = useState<{ payload: string; dataUrl: string }>({
    payload: "",
    dataUrl: "",
  });

  const validAmount = Number.isFinite(amount) && amount >= 20 && amount <= 50000;
  const fee = method === "CRYPTO" && Number.isFinite(amount) ? Math.round(amount * config.cryptoFeePercent) / 100 : 0;
  const totalPayable = Number.isFinite(amount) ? amount + fee : 0;
  const targetAddress = method === "UPI" ? config.upiId : config.cryptoAddress;

  const qrPayload = !open || !validAmount || !targetAddress
    ? ""
    : method === "UPI"
      ? buildUpiPaymentUri({
          upiId: config.upiId,
          payeeName: config.siteName || "RISX-SMS",
          amount: totalPayable,
          note: config.upiNote || `Wallet deposit INR ${totalPayable.toFixed(2)}`,
        })
      : config.cryptoAddress;

  useEffect(() => {
    if (!qrPayload) return;
    let active = true;
    generateQrDataUrl(qrPayload)
      .then((dataUrl) => {
        if (active) setQrState({ payload: qrPayload, dataUrl });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const qrDataUrl = qrPayload && qrState.payload === qrPayload ? qrState.dataUrl : "";

  if (!open) return null;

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
              value={Number.isFinite(amount) ? amount : ""}
              onChange={(e) => setAmount(e.target.value === "" ? NaN : Number(e.target.value))}
              className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono num outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <div className="risx-card-2 p-4 space-y-3">
            {validAmount && qrDataUrl ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="bg-white p-2.5 rounded-lg border shrink-0" style={{ borderColor: "var(--border)" }}>
                  <Image
                    src={qrDataUrl}
                    alt={`${method} payment QR for ₹${totalPayable.toFixed(2)}`}
                    width={156}
                    height={156}
                    unoptimized
                    className="block rounded"
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left w-full">
                  <div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {method === "UPI" ? "Scan with any UPI app" : "Scan USDT (TRC20) address"}
                    </div>
                    <div className="text-base font-medium font-mono num mt-0.5">
                      Pay ₹{totalPayable.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border" style={{ backgroundColor: "var(--card)", borderColor: "var(--border)" }}>
                    <code className="text-xs font-mono truncate" style={{ color: "var(--accent-text)" }}>
                      {targetAddress}
                    </code>
                    <button
                      type="button"
                      onClick={copyAddr}
                      className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 hover:opacity-80"
                      style={{ color: "var(--fg-2)" }}
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                      ) : (
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                      )}
                      Copy
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    {method === "UPI" && (
                      <a
                        href={qrPayload}
                        className="px-2.5 h-8 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
                        style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                        Open UPI app
                      </a>
                    )}
                    <a
                      href={qrDataUrl}
                      download={`risx-${method.toLowerCase()}-qr-${totalPayable.toFixed(0)}.png`}
                      className="px-2.5 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--card-hover)]"
                      style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                      Save QR
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-4 flex flex-col items-center gap-2 text-center text-xs" style={{ color: "var(--muted)" }}>
                <QrCode className="w-5 h-5" strokeWidth={1.5} />
                <span>
                  {!targetAddress
                    ? `${method} payment address is not configured yet`
                    : "Enter an amount between ₹20 and ₹50,000 to generate a custom payment QR"}
                </span>
              </div>
            )}
            {method === "UPI" && config.upiNote && (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                {config.upiNote}
              </p>
            )}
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
