"use client";

import { memo, useEffect, useState } from "react";
import { CheckCircle2, Clock, Copy, Maximize2, RotateCcw, XCircle } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { formatPhoneWithCountryCode } from "@/lib/phone";
import { useToast } from "@/components/ToastProvider";
import { CountryFlag } from "@/components/CountryFlag";
import { ServiceIcon } from "@/components/ServiceIcon";
import type { OrderRecord } from "./types";

export const ActiveOrdersGrid = memo(function ActiveOrdersGrid({
  orders,
  currency,
  actingOrderId,
  onAction,
  onReget,
  onOpenPopup,
}: {
  orders: OrderRecord[];
  currency: string;
  actingOrderId: number | null;
  onAction: (orderId: number, status: number) => void;
  onReget: (orderId: number) => void;
  onOpenPopup?: (orderId: number) => void;
}) {
  const { showToast } = useToast();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="grid md:grid-cols-2 gap-4">
      {orders.map((ord) => {
        const secLeft = ord.expiresAt
          ? Math.max(0, Math.floor((new Date(ord.expiresAt).getTime() - nowMs) / 1000))
          : 0;
        const mins = Math.floor(secLeft / 60);
        const secs = secLeft % 60;
        const lockLeft = Math.max(
          0,
          ord.cancelLockSeconds -
            Math.floor((nowMs - new Date(ord.createdAt).getTime()) / 1000)
        );

        const formattedPhone = formatPhoneWithCountryCode(
          ord.phoneNumber,
          ord.countryCode,
          ord.countryName
        );

        return (
          <div key={ord.id} className="risx-card-2 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <ServiceIcon code={ord.serviceCode} name={ord.serviceName} size={28} />
                <div className="min-w-0">
                  <div className="font-medium text-sm flex items-center gap-1.5 truncate">
                    <span className="truncate">{ord.serviceName}</span>
                    <CountryFlag countryCode={ord.countryCode} countryName={ord.countryName} size={16} />
                    <span className="truncate">{ord.countryName}</span>
                  </div>
                  <div className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
                    #{ord.id} · {formatMoney(ord.sellPrice, currency)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded border text-xs font-mono num"
                  style={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    color: "var(--fg-2)",
                  }}
                >
                  <Clock className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                  {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
                </span>
                {onOpenPopup && (
                  <button
                    type="button"
                    onClick={() => onOpenPopup(ord.id)}
                    className="w-7 h-7 rounded border flex items-center justify-center cursor-pointer hover:bg-[var(--card)]"
                    style={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      color: "var(--fg-2)",
                    }}
                    title="Open order popup"
                    aria-label="Open order popup"
                  >
                    <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-2 p-3 rounded-lg border"
              style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
            >
              <code className="font-mono font-medium text-base num">
                {formattedPhone || "Assigning"}
              </code>
              {formattedPhone && (
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(formattedPhone);
                    showToast("Number copied", "success");
                  }}
                  className="px-2.5 h-7 rounded border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card-2)]"
                  style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} /> Copy
                </button>
              )}
            </div>

            {ord.otpCode ? (
              <div
                className="p-3 rounded-lg border flex items-center justify-between gap-2"
                style={{
                  backgroundColor: "var(--bg-deep)",
                  borderColor: "var(--green)",
                }}
              >
                <div>
                  <div className="text-xs font-mono" style={{ color: "var(--green)" }}>
                    OTP received
                  </div>
                  <div className="text-xl font-mono font-semibold tracking-[0.14em] num mt-0.5">
                    {ord.otpCode}
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(ord.otpCode || "");
                    showToast("OTP copied", "success");
                  }}
                  className="risx-btn-primary px-3 h-8 rounded-lg text-xs font-medium cursor-pointer"
                >
                  Copy code
                </button>
              </div>
            ) : (
              <div className="text-xs font-mono flex items-center gap-2" style={{ color: "var(--muted)" }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--primary)" }} />
                Waiting for incoming SMS
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {!ord.otpCode && (
                <button
                  disabled={actingOrderId === ord.id}
                  onClick={() => onAction(ord.id, -1)}
                  className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer num hover:bg-[var(--card)]"
                  style={{
                    borderColor: "var(--red)",
                    color: "var(--red)",
                  }}
                >
                  <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {actingOrderId === ord.id
                    ? "Cancelling..."
                    : lockLeft > 0
                    ? `Cancel (${lockLeft}s)`
                    : "Cancel & refund"}
                </button>
              )}
              {ord.multiSms && ord.otpCode && (
                <>
                  <button
                    disabled={actingOrderId === ord.id}
                    onClick={() => onAction(ord.id, 3)}
                    className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card)]"
                    style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                  >
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} /> Next SMS
                  </button>
                  <button
                    disabled={actingOrderId === ord.id}
                    onClick={() => onReget(ord.id)}
                    className="px-3 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card)]"
                    style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                  >
                    Re-get
                  </button>
                </>
              )}
              {ord.otpCode && (
                <button
                  disabled={actingOrderId === ord.id}
                  onClick={() => onAction(ord.id, 6)}
                  className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card)]"
                  style={{ borderColor: "var(--green)", color: "var(--green)" }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Complete
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
});
