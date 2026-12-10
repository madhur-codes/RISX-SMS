import Link from "next/link";
import { Users, Code2, TrendingUp } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export default function AffiliateInfoPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-14 space-y-10">
        <div className="risx-banner rounded-3xl p-8 sm:p-12 text-white text-center space-y-4">
          <h1 className="text-3xl sm:text-4xl font-black">Earn 20% Referral Deposit Bonus</h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl mx-auto">
            Invite developers, QA teams, and marketers to RISX-SMS and earn 20% automatic wallet
            payouts on every approved deposit your referrals make forever.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard?tab=affiliate"
              className="px-6 py-3 rounded-xl font-bold text-sm bg-white text-slate-900 inline-block"
            >
              Get Your Referral Link
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {[
            {
              icon: Code2,
              title: "For Developers",
              desc: "Embed RISX-SMS inside automation bots, SaaS tools, or SDKs and earn passive margin on all API traffic.",
            },
            {
              icon: TrendingUp,
              title: "For Arbitrators",
              desc: "Drive targeted traffic using custom referral links with instant real-time attribution.",
            },
            {
              icon: Users,
              title: "Instant Crediting",
              desc: "Commissions credit directly to your spendable wallet balance whenever referrals fund their wallet.",
            },
          ].map((c) => (
            <div key={c.title} className="risx-card p-6 space-y-3">
              <c.icon className="w-6 h-6" style={{ color: "var(--primary)" }} />
              <h2 className="font-bold text-base">{c.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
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
