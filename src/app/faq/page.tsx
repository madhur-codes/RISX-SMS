"use client";

import { useState } from "react";
import { Search, ChevronDown, MessageCircle } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useToast } from "@/components/ToastProvider";

const FAQ_CATEGORIES = [
  {
    category: "Getting Started",
    items: [
      {
        q: "How do I create an account and buy a number?",
        a: "Sign up for free, add funds via UPI or Crypto (or redeem a gift code in Balance History), pick your service and country on the Dashboard, and click Buy to receive your number immediately.",
      },
      {
        q: "Do I need a physical SIM card?",
        a: "No. All numbers are cloud-hosted virtual numbers managed completely through the RISX-SMS dashboard or API.",
      },
    ],
  },
  {
    category: "Orders & Refunds",
    items: [
      {
        q: "What if the OTP never arrives?",
        a: "If no SMS arrives within the 20-minute window or you cancel after the short provider lock countdown, 100% of the order amount is automatically refunded to your wallet.",
      },
      {
        q: "Can I receive multiple OTPs on one number?",
        a: "Yes, services marked MULTI OTP allow clicking 'Next SMS' (status 3) or 'Re-get Number' after completion.",
      },
    ],
  },
  {
    category: "API & Webhooks",
    items: [
      {
        q: "Is RISX-SMS compatible with SMS-Activate / SastaSMS clients?",
        a: "Yes. Use /stubs/handler_api.php with your risx_... API key. Both plain-text and &format=json responses are supported.",
      },
      {
        q: "How are webhooks signed?",
        a: "Every webhook POST includes an X-Signature header containing the HMAC-SHA256 hex digest of the raw JSON body signed with your webhook secret.",
      },
    ],
  },
  {
    category: "Wallet & Affiliate",
    items: [
      {
        q: "How do I redeem a gift code?",
        a: "Open Dashboard → Balance History, enter your gift code (try WELCOME50 if enabled), and click Claim.",
      },
      {
        q: "How does the Affiliate program work?",
        a: "Share your referral link from Dashboard → Affiliate and earn 20% commission whenever your referrals deposit funds into their wallet.",
      },
    ],
  },
];

export default function FaqPage() {
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>("Getting Started-0");
  const [feedback, setFeedback] = useState("");
  const [consent, setConsent] = useState(false);

  const filtered = FAQ_CATEGORIES.map((cat) => ({
    ...cat,
    items: cat.items.filter(
      (it) =>
        it.q.toLowerCase().includes(query.toLowerCase()) ||
        it.a.toLowerCase().includes(query.toLowerCase())
    ),
  })).filter((c) => c.items.length > 0);

  return (
    <div className="min-h-screen flex flex-col">
      <div
        className="text-center py-2 px-4 text-xs font-semibold text-white"
        style={{ background: "var(--gradient-btn)" }}
      >
        Virtual OTP numbers starting from ₹7 • Instant Refunds • 24/7 Automated Delivery
      </div>
      <SiteHeader />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-black">Help Center & FAQ</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Find answers about activations, refunds, API integration, and payments.
          </p>
          <div className="relative max-w-md mx-auto pt-2">
            <Search
              className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 mt-1"
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search help articles..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none"
              style={{
                backgroundColor: "var(--card)",
                borderColor: "var(--border)",
                color: "var(--fg)",
              }}
            />
          </div>
        </div>

        <div className="space-y-8">
          {filtered.map((cat) => (
            <div key={cat.category} className="space-y-3">
              <h2 className="text-lg font-bold" style={{ color: "var(--primary)" }}>
                {cat.category}
              </h2>
              <div className="space-y-2.5">
                {cat.items.map((item, idx) => {
                  const key = `${cat.category}-${idx}`;
                  const isOpen = openKey === key;
                  return (
                    <div key={key} className="risx-card overflow-hidden">
                      <button
                        onClick={() => setOpenKey(isOpen ? null : key)}
                        className="w-full px-5 py-3.5 flex items-center justify-between text-left font-semibold text-sm cursor-pointer"
                      >
                        <span>{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div
                          className="px-5 pb-4 pt-3 text-sm border-t leading-relaxed"
                          style={{ color: "var(--muted)", borderColor: "var(--border)" }}
                        >
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="risx-card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold">
            <MessageCircle className="w-4 h-4" style={{ color: "var(--primary)" }} />
            Still need help? Send a question
          </div>
          <textarea
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Describe your question or issue..."
            className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <label className="flex items-center gap-2 text-xs" style={{ color: "var(--muted)" }}>
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            I agree to share this message with RISX-SMS support.
          </label>
          <button
            disabled={!consent || !feedback.trim()}
            onClick={() => {
              setFeedback("");
              showToast("Message received! Our support team will follow up.", "success");
            }}
            className="risx-btn-primary px-5 py-2 rounded-xl text-sm font-bold cursor-pointer"
          >
            Send
          </button>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
