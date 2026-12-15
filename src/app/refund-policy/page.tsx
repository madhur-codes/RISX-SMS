import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "Automatic wallet refund rules for cancelled or expired OTP activations on RISX-SMS.",
  alternates: { canonical: "/refund-policy" },
  robots: { index: false, follow: true },
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em]">Refund policy</h1>
        <p className="text-xs" style={{ color: "var(--muted)" }}>Effective Date: March 22, 2026</p>
        <div className="risx-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          <p>Users are only charged upon successful SMS OTP delivery. If an activation is cancelled before receiving a code or expires after the 20-minute window without an SMS, 100% of the order fee is automatically refunded to your RISX-SMS wallet balance.</p>
          <p>Once an SMS verification code is delivered to your activation, the order is considered fulfilled and non-refundable.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
