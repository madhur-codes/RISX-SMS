import Link from "next/link";
import { Cpu, Server, Radio } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function EarnPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--primary)" }}>
            Supplier & Provider Program
          </span>
          <h1 className="text-3xl sm:text-4xl font-black">Earn With RISX-SMS</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Monetize SIM inventory, GoIP hardware, GSM modems, or wholesale OTP API routes.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Server,
              title: "API Partners",
              desc: "Connect existing SMS aggregation routes via standardized webhook & REST callbacks.",
            },
            {
              icon: Cpu,
              title: "GSM-Modem Owners",
              desc: "Turn idle multi-port USB GSM pools into automated recurring revenue.",
            },
            {
              icon: Radio,
              title: "GoIP Gateways",
              desc: "Plug 8/16/32-channel GoIP banks directly into our high-demand regional queues.",
            },
          ].map((c) => (
            <div key={c.title} className="risx-card p-6 space-y-3">
              <c.icon className="w-7 h-7" style={{ color: "var(--secondary)" }} />
              <h2 className="font-bold text-lg">{c.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                {c.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link href="/contact" className="risx-btn-primary px-6 py-3 rounded-xl font-bold text-sm inline-block">
            Apply as a Supplier
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
