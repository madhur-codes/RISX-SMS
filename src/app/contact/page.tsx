import { Mail, MessageSquare, Send, HelpCircle } from "lucide-react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function ContactPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="text-center space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black">Contact Us</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Reach our support team 24/7 in English or Hindi for deposits, API help, or orders.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="risx-card p-6 space-y-3">
            <Send className="w-6 h-6" style={{ color: "var(--secondary)" }} />
            <h2 className="font-bold text-base">Telegram Support</h2>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Fastest response for deposits, API keys, and bulk inquiries.
            </p>
            <div className="text-sm font-mono font-semibold" style={{ color: "var(--primary)" }}>
              @RISXSMS_Support
            </div>
          </div>

          <div className="risx-card p-6 space-y-3">
            <MessageSquare className="w-6 h-6" style={{ color: "var(--green)" }} />
            <h2 className="font-bold text-base">WhatsApp Support</h2>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Available daily in Hindi & English for instant assistance.
            </p>
            <div className="text-sm font-mono font-semibold" style={{ color: "var(--primary)" }}>
              +91 9000000000
            </div>
          </div>

          <div className="risx-card p-6 space-y-3">
            <Mail className="w-6 h-6" style={{ color: "var(--primary)" }} />
            <h2 className="font-bold text-base">Email Support</h2>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              For billing disputes, partnership inquiries, and compliance requests.
            </p>
            <div className="text-sm font-mono font-semibold" style={{ color: "var(--primary)" }}>
              support@risxsms.pro
            </div>
          </div>
        </div>

        <div className="risx-card p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <HelpCircle className="w-6 h-6 shrink-0" style={{ color: "var(--primary)" }} />
            <div>
              <div className="font-bold text-sm">Looking for quick answers?</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                Check our Help Center & API documentation before opening a ticket.
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              href="/faq"
              className="px-4 py-2 rounded-xl border text-sm font-semibold"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              Visit FAQ
            </Link>
            <Link href="/docs" className="risx-btn-primary px-4 py-2 rounded-xl text-sm font-bold">
              API Docs
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
