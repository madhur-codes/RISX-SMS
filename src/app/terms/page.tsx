import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of service and acceptable use policy for RISX-SMS virtual numbers.",
  alternates: { canonical: "/terms" },
  robots: { index: false, follow: true },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em]">Terms of service</h1>
        <p className="text-xs" style={{ color: "var(--muted)" }}>Effective Date: March 22, 2026</p>
        <div className="risx-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          <p>By using RISX-SMS, you agree to use virtual verification numbers strictly for lawful software testing, privacy protection, and authorized account verification.</p>
          <p>You are responsible for securing your dashboard password, API keys, and webhook signing secrets. Automated abusive traffic exceeding API rate limits may be throttled.</p>
          <p>Service availability and country stock depend on upstream carrier routing and may fluctuate dynamically.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
