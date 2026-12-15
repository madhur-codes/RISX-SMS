import type { Metadata } from "next";
import { Send, HelpCircle, ExternalLink } from "lucide-react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Reach RISX-SMS support 24/7 on Telegram for deposits, OTP activations, or developer API assistance.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-14 space-y-10">
        <div className="space-y-2">
          <h1 className="text-3xl font-medium tracking-[-0.02em]">Contact us</h1>
          <p className="text-sm" style={{ color: "var(--fg-2)" }}>
            Reach our support team 24/7 in English or Hindi for deposits, API setup, or orders
          </p>
        </div>

        <div className="risx-card p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
              <h2 className="font-medium text-base">Telegram support</h2>
            </div>
            <p className="text-sm leading-relaxed max-w-xl" style={{ color: "var(--fg-2)" }}>
              Fastest response for deposit approvals, API keys, and order assistance.
            </p>
            <div className="text-sm font-mono" style={{ color: "var(--primary)" }}>
              @RISXSMS_Support
            </div>
          </div>
          <a
            href="https://t.me/RISXSMS_Support"
            target="_blank"
            rel="noopener noreferrer"
            className="risx-btn-primary px-5 h-10 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 shrink-0"
          >
            Message on Telegram <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
          </a>
        </div>

        <div className="risx-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
            <div>
              <div className="font-medium text-sm">Looking for quick answers</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                Check our Help center and API docs before opening a ticket
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href="/faq"
              className="px-4 h-9 rounded-lg border text-xs font-medium inline-flex items-center hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
            >
              Visit FAQ
            </Link>
            <Link
              href="/docs"
              className="risx-btn-primary px-4 h-9 rounded-lg text-xs font-medium inline-flex items-center"
            >
              API docs
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
