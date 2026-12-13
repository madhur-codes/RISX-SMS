import Link from "next/link";
import { Users, Code2, TrendingUp } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AffiliateInfoPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-14 space-y-10">
        <div className="risx-banner rounded-2xl p-8 sm:p-12 space-y-4">
          <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
            Affiliate program
          </span>
          <h1 className="text-3xl font-medium tracking-[-0.02em]">
            Earn 20% referral deposit bonus
          </h1>
          <p className="text-sm sm:text-base max-w-2xl leading-relaxed" style={{ color: "var(--fg-2)" }}>
            Invite developers, QA teams, and marketers to RISX-SMS and earn 20% automatic wallet
            payouts on every approved deposit your referrals make.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard?tab=affiliate"
              className="risx-btn-primary px-6 h-10 rounded-lg font-medium text-sm inline-flex items-center"
            >
              Get your referral link
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Code2,
              title: "For developers",
              desc: "Embed RISX-SMS inside automation bots, SaaS tools, or SDKs and earn passive margin on all referred deposits.",
            },
            {
              icon: TrendingUp,
              title: "For arbitrators",
              desc: "Drive targeted traffic using custom referral links with instant real-time attribution.",
            },
            {
              icon: Users,
              title: "Instant crediting",
              desc: "Commissions credit directly to your spendable wallet balance whenever referrals fund their wallet.",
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
      </main>
      <SiteFooter />
    </div>
  );
}
