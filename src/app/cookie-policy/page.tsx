import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Session and preference cookie usage on RISX-SMS.",
  alternates: { canonical: "/cookie-policy" },
  robots: { index: false, follow: true },
};

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="text-3xl font-medium tracking-[-0.02em]">Cookie policy</h1>
        <p className="text-xs" style={{ color: "var(--muted)" }}>Effective Date: March 22, 2026</p>
        <div className="risx-card p-6 space-y-4 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
          <p>RISX-SMS uses strictly necessary HTTP-only session cookies (`risx_session`) to keep you securely signed into your dashboard.</p>
          <p>UI preferences such as dark/light theme (`risx_theme`) are stored locally in your browser&apos;s `localStorage`.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
