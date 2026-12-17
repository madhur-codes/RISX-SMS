"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { formatPhoneWithCountryCode } from "@/lib/phone";
import { useToast } from "@/components/ToastProvider";
import { CountryFlag } from "@/components/CountryFlag";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { OrderRecord } from "./types";

export interface PendingPurchasePreview {
  serviceCode: string;
  serviceName: string;
  countryCode: string;
  countryName: string;
  price?: number;
}

export function OrderModal({
  open,
  pending,
  order,
  currency,
  actingOrderId,
  onClose,
  onAction,
  onReget,
}: {
  open: boolean;
  pending: PendingPurchasePreview | null;
  order: OrderRecord | null;
  currency: string;
  actingOrderId: number | null;
  onClose: () => void;
  onAction: (orderId: number, status: number) => void;
  onReget: (orderId: number) => void;
}) {
  const { showToast } = useToast();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!open || !order) return;
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, [open, order]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && order) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, order, onClose]);

  if (!open || (!pending && !order)) return null;

  const isAssigning = !order && Boolean(pending);
  const serviceCode = order?.serviceCode || pending?.serviceCode || "";
  const serviceName = order?.serviceName || pending?.serviceName || "";
  const countryCode = order?.countryCode || pending?.countryCode || "";
  const countryName = order?.countryName || pending?.countryName || "";
  const price = order?.sellPrice ?? pending?.price;

  const secLeft = order?.expiresAt
    ? Math.max(0, Math.floor((new Date(order.expiresAt).getTime() - nowMs) / 1000))
    : 0;
  const mins = Math.floor(secLeft / 60);
  const secs = secLeft % 60;
  const lockLeft = order
    ? Math.max(
        0,
        order.cancelLockSeconds -
          Math.floor((nowMs - new Date(order.createdAt).getTime()) / 1000)
      )
    : 0;

  const formattedPhone = order
    ? formatPhoneWithCountryCode(order.phoneNumber, order.countryCode, order.countryName)
    : "";
  const isFinal = order
    ? ["completed", "cancelled", "expired", "failed"].includes(order.status)
    : false;
  const isActing = Boolean(order && actingOrderId === order.id);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isAssigning ? "Assigning virtual number" : `Order #${order?.id}`}
    >
      <div
        className="fixed inset-0 bg-black/65"
        onClick={() => {
          if (order) onClose();
        }}
      />

      <div
        className="relative z-10 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 sm:p-6 space-y-4"
        style={{
          backgroundColor: "var(--card)",
          borderColor: "var(--border-2)",
          boxShadow: "var(--shadow-float)",
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ServiceIcon code={serviceCode} name={serviceName} size={36} />
            <div className="min-w-0">
              <div className="font-medium text-base flex items-center gap-1.5 truncate">
                <span className="truncate">{serviceName}</span>
                {countryCode && (
                  <CountryFlag countryCode={countryCode} countryName={countryName} size={18} />
                )}
                <span className="truncate">{countryName}</span>
              </div>
              <div className="text-xs font-mono num mt-0.5" style={{ color: "var(--muted)" }}>
                {order ? `#${order.id}` : "Requesting slot"}
                {typeof price === "number" ? ` · ${formatMoney(price, currency)}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {order && !isFinal && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded border text-xs font-mono num"
                style={{
                  backgroundColor: "var(--bg-deep)",
                  borderColor: "var(--border)",
                  color: "var(--fg-2)",
                }}
              >
                <Clock className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
              </span>
            )}
            {order && (
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card-2)]"
                style={{ borderColor: "var(--border)", color: "var(--muted)" }}
                aria-label="Close popup"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>

        {isAssigning ? (
          <div
            className="p-5 rounded-xl border flex flex-col items-center justify-center text-center gap-3"
            style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
          >
            <Loader2
              className="w-6 h-6 animate-spin"
              strokeWidth={1.5}
              style={{ color: "var(--primary)" }}
            />
            <div className="space-y-1">
              <div className="text-sm font-medium">Assigning virtual number</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                Allocating route and locking balance...
              </div>
            </div>
          </div>
        ) : (
          order && (
            <>
              {/* Phone number */}
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between gap-2"
                style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Phone number
                  </div>
                  <code className="font-mono font-semibold text-lg num block truncate mt-0.5">
                    {formattedPhone || "Assigning"}
                  </code>
                </div>
                {formattedPhone && (
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(formattedPhone);
                      showToast("Number copied", "success");
                    }}
                    className="px-3 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-2)] shrink-0"
                    style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                  >
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} /> Copy
                  </button>
                )}
              </div>

              {/* OTP code / waiting box */}
              {order.otpCode ? (
                <div
                  className="p-4 rounded-xl border flex items-center justify-between gap-3"
                  style={{
                    backgroundColor: "var(--bg-deep)",
                    borderColor: "var(--green)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono" style={{ color: "var(--green)" }}>
                      OTP received
                    </div>
                    <div className="text-2xl font-mono font-semibold tracking-[0.16em] num mt-0.5">
                      {order.otpCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(order.otpCode || "");
                      showToast("OTP copied", "success");
                    }}
                    className="risx-btn-primary px-3.5 h-9 rounded-lg text-xs font-medium cursor-pointer shrink-0"
                  >
                    Copy code
                  </button>
                </div>
              ) : isFinal ? (
                <div
                  className="p-3.5 rounded-xl border text-xs font-mono"
                  style={{
                    backgroundColor: "var(--bg-deep)",
                    borderColor: "var(--border)",
                    color: "var(--muted)",
                  }}
                >
                  Order status: {order.status}
                </div>
              ) : (
                <div
                  className="p-3.5 rounded-xl border flex items-center justify-between gap-2"
                  style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
                >
                  <div className="flex items-center gap-2.5 text-xs font-mono" style={{ color: "var(--fg-2)" }}>
                    <span
                      className="w-2 h-2 rounded-full animate-pulse shrink-0"
                      style={{ backgroundColor: "var(--primary)" }}
                    />
                    <span>Waiting for incoming SMS</span>
                  </div>
                  <span className="text-[11px] font-mono" style={{ color: "var(--muted)" }}>
                    Auto-checking
                  </span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {!order.otpCode && !isFinal && (
                    <button
                      type="button"
                      disabled={isActing}
                      onClick={() => onAction(order.id, -1)}
                      className="px-3.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer num hover:bg-[var(--card-2)] disabled:opacity-60"
                      style={{
                        borderColor: "var(--red)",
                        color: "var(--red)",
                      }}
                    >
                      <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {isActing
                        ? "Cancelling..."
                        : lockLeft > 0
                        ? `Cancel (${lockLeft}s)`
                        : "Cancel & refund"}
                    </button>
                  )}

                  {order.multiSms && order.otpCode && !isFinal && (
                    <>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => onAction(order.id, 3)}
                        className="px-3 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-2)] disabled:opacity-60"
                        style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} /> Next SMS
                      </button>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => onReget(order.id)}
                        className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-2)] disabled:opacity-60"
                        style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                      >
                        Re-get
                      </button>
                    </>
                  )}

                  {order.otpCode && !isFinal && (
                    <button
                      type="button"
                      disabled={isActing}
                      onClick={() => onAction(order.id, 6)}
                      className="px-3.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-2)] disabled:opacity-60"
                      style={{ borderColor: "var(--green)", color: "var(--green)" }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Complete
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-2)] ml-auto"
                  style={{ borderColor: "var(--border)", color: "var(--fg-2)" }}
                >
                  {isFinal ? "Done" : "Minimize"}
                </button>
              </div>
            </>
          )
        )}
      </div>
    </div>
  );
}
