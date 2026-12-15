import type { Metadata } from "next";
import Link from "next/link";
import { Cpu, Server, Radio } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Earn & Supplier Program",
  description:
    "Monetize SIM hardware and wholesale routes or earn 20% affiliate commissions with RISX-SMS.",
  alternates: {
    canonical: "/earn",
  },
};

export default function EarnPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-14 space-y-10">
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
            Supplier &amp; provider program
          </span>
          <h1 className="text-3xl font-medium tracking-[-0.02em]">Earn with RISX-SMS</h1>
          <p className="text-sm" style={{ color: "var(--fg-2)" }}>
            Monetize SIM inventory, GoIP hardware, GSM modems, or wholesale OTP API routes
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Server,
              title: "API partners",
              desc: "Connect existing SMS aggregation routes via standardized webhook and REST callbacks.",
            },
            {
              icon: Cpu,
              title: "GSM-modem owners",
              desc: "Turn idle multi-port USB GSM pools into automated recurring revenue.",
            },
            {
              icon: Radio,
              title: "GoIP gateways",
              desc: "Plug 8, 16, or 32-channel GoIP banks directly into regional verification queues.",
            },
          ].map((c) => (
            <div key={c.title} className="risx-card p-6 space-y-3">
              <c.icon className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <h2 className="font-medium text-base">{c.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        <div>
          <Link
            href="/contact"
            className="risx-btn-primary px-6 h-10 rounded-lg font-medium text-sm inline-flex items-center"
          >
            Apply as a supplier
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
