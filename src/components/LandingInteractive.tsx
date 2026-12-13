"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ArrowRight } from "lucide-react";

const FAQS = [
  {
    q: "How does RISX-SMS virtual number verification work?",
    a: "Choose your target service and country in the dashboard, purchase a temporary virtual number with one click, enter that number into the app or website you are verifying, and receive your OTP code in real time inside your dashboard or via webhook.",
  },
  {
    q: "How long does each virtual number remain active?",
    a: "Each activation remains active for up to 20 minutes. Multi-SMS services let you request additional codes during the active window, or re-get the same number after completion.",
  },
  {
    q: "Which platforms and countries are supported?",
    a: "RISX-SMS supports 2,900+ platforms including WhatsApp, Telegram, Google, Facebook, Instagram, X, Discord, Amazon, and more across 180+ countries.",
  },
  {
    q: "What happens if an SMS code never arrives?",
    a: "You are never charged for undelivered SMS. Simply click Cancel once the short lock window passes, or let the 20-minute timer expire—your wallet is automatically refunded in full.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3 max-w-3xl mx-auto">
      {FAQS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="risx-card overflow-hidden transition-colors"
          >
            <button
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-5 py-4 flex items-center justify-between text-left font-medium text-sm sm:text-base cursor-pointer hover:bg-[var(--card-2)] transition-colors"
              style={{ color: "var(--fg)" }}
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                  isOpen ? "rotate-180" : ""
                }`}
                strokeWidth={1.5}
                style={{ color: "var(--muted)" }}
              />
            </button>
            {isOpen && (
              <div
                className="px-5 pb-4 text-sm leading-relaxed border-t pt-3"
                style={{ color: "var(--fg-2)", borderColor: "var(--border)" }}
              >
                {item.a}
              </div>
            )}
          </div>
        );
      })}
      <div className="text-center pt-4">
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
          style={{ color: "var(--primary)" }}
        >
          Contact our support team <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
        </Link>
      </div>
    </div>
  );
}
