import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How RISX-SMS handles account credentials, telemetry, and data protection.",
  alternates: { canonical: "/privacy-policy" },
  robots: { index: false, follow: true },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em]">Privacy policy</h1>
        <p className="text-xs" style={{ color: "var(--muted)" }}>Effective Date: March 22, 2026</p>
        <div className="risx-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          <p>RISX-SMS stores only essential account credentials (name, email, hashed passwords), API keys, wallet transaction logs, and order telemetry required to deliver OTP verification numbers.</p>
          <p>Passwords are encrypted using strong salted bcrypt hashing. Payment references submitted for manual UPI or cryptocurrency top-ups are reviewed solely to credit your account balance.</p>
          <p>We do not sell personal account details to third parties. Contact @RISXSMS_Support on Telegram for data deletion requests.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
