import type { Metadata } from "next";
import Link from "next/link";
import { cacheLife } from "next/cache";
import {
  Zap,
  Globe,
  ShieldCheck,
  Clock,
  Check,
  Star,
  Lock,
  Coins,
  Activity,
  Award,
  ArrowRight,
  Terminal,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqAccordion } from "@/components/LandingInteractive";
import { CountryFlag } from "@/components/CountryFlag";
import { ServiceIcon } from "@/components/ServiceIcon";
import { fetchUpstreamServices } from "@/lib/sastasms";

const POPULAR_PREVIEW = [
  { code: "ig", name: "Instagram + Threads", price: "₹7.21", tag: "Single OTP" },
  { code: "tg", name: "Telegram", price: "₹15.59", tag: "Multi OTP" },
  { code: "go", name: "Google / Gmail", price: "₹9.50", tag: "Single OTP" },
  { code: "wa", name: "WhatsApp", price: "₹43.25", tag: "Single OTP" },
  { code: "fb", name: "Facebook", price: "₹8.40", tag: "Single OTP" },
  { code: "ds", name: "Discord", price: "₹9.80", tag: "Single OTP" },
];

async function getPopularPreview() {
  "use cache";
  cacheLife({ revalidate: 300 });
  try {
    const res = await fetchUpstreamServices(false);
    if (!res.services || res.services.length === 0) return POPULAR_PREVIEW;
    const byCode = new Map(res.services.map((s) => [s.code.toLowerCase(), s]));
    return POPULAR_PREVIEW.map((item) => {
      const live = byCode.get(item.code.toLowerCase());
      if (!live || typeof live.price !== "number" || live.price <= 0) return item;
      return {
        ...item,
        price: `₹${live.price.toFixed(2)}`,
      };
    });
  } catch {
    return POPULAR_PREVIEW;
  }
}

const siteUrl = (process.env.NEXT_PUBLIC_CANONICAL_URL || "https://risxsms.vercel.app").replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "RISX-SMS — Cheapest Virtual Numbers For OTP",
  description:
    "Instant virtual phone numbers for SMS OTP verification across 180+ countries and 2,900+ apps. Fast delivery, Telegram bot, API, and automatic refunds.",
  alternates: {
    canonical: "/",
  },
};

export default async function HomePage() {
  const popularPreview = await getPopularPreview();
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "RISX-SMS",
        alternateName: ["RISX SMS", "RISX-SMS OTP"],
        url: siteUrl,
      },
      {
        "@type": "Organization",
        name: "RISX-SMS",
        url: siteUrl,
        logo: `${siteUrl}/icon`,
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="py-10 px-4 sm:py-16 lg:py-24 sm:px-6 border-b" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 lg:space-y-6 min-w-0">
              <div
                className="inline-flex items-center gap-2 text-xs font-normal"
                style={{ color: "var(--muted)" }}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: "var(--green)" }}
                />
                <span className="num">Trusted by 50,000+ users · 180+ countries</span>
              </div>

              <h1
                className="text-3xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.03em] leading-[1.08]"
                style={{ color: "var(--fg)" }}
              >
                Virtual phone numbers for instant SMS OTPs
              </h1>

              <p
                className="text-sm sm:text-lg max-w-xl leading-relaxed font-normal"
                style={{ color: "var(--fg-2)" }}
              >
                Provision temporary numbers across 180+ countries in seconds. Receive verification
                codes in the web switchboard, Telegram bot, or via webhook with automatic full
                refunds when no SMS arrives.
              </p>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href="/register"
                  className="risx-btn-primary px-4 sm:px-5 h-11 rounded-lg font-medium text-sm inline-flex items-center justify-center gap-2"
                >
                  Get started free <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </Link>
                <Link
                  href="/login"
                  className="sm:hidden px-4 h-11 rounded-lg font-medium text-sm border inline-flex items-center justify-center transition-colors hover:bg-[var(--card-2)]"
                  style={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border-2)",
                    color: "var(--fg)",
                  }}
                >
                  Log in
                </Link>
                <Link
                  href="/#how-it-works"
                  className="hidden sm:inline-flex px-5 h-11 rounded-lg font-medium text-sm border items-center transition-colors hover:bg-[var(--card-2)]"
                  style={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border-2)",
                    color: "var(--fg)",
                  }}
                >
                  How it works
                </Link>
              </div>

              {/* Dedicated Mobile Quick Live OTP Preview Card */}
              <div className="lg:hidden risx-panel p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono" style={{ color: "var(--fg-2)" }}>
                    Live OTP switchboard
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono num" style={{ color: "var(--green)" }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--green)" }} />
                    1.8s delivery
                  </span>
                </div>
                <div
                  className="p-3 rounded-lg border flex items-center justify-between gap-3"
                  style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] inline-flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
                      <ServiceIcon code="tg" name="Telegram" size={16} />
                      <span>Telegram</span>
                      <CountryFlag countryCode="187" countryName="United States" size={16} />
                      <span>US</span>
                    </div>
                    <div className="text-sm font-mono font-medium num mt-0.5 truncate">
                      +1 4158904312
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                      OTP code
                    </div>
                    <div className="text-base font-mono font-semibold tracking-[0.12em] num" style={{ color: "var(--primary)" }}>
                      247834
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 pt-1 max-w-md text-xs" style={{ color: "var(--fg-2)" }}>
                {[
                  { icon: Zap, label: "Instant delivery" },
                  { icon: Globe, label: "180+ countries" },
                  { icon: ShieldCheck, label: "No personal SIM" },
                  { icon: Clock, label: "20-minute window" },
                ].map((f) => (
                  <div key={f.label} className="flex items-center gap-2">
                    <f.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                    <span>{f.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Desktop Product Moment: Full OTP Routing Terminal & Signal Trace */}
            <div className="hidden lg:block lg:col-span-6 min-w-0">
              <div className="risx-panel overflow-hidden">
                {/* Terminal Bar */}
                <div
                  className="px-5 py-3.5 border-b flex items-center justify-between text-xs"
                  style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
                >
                  <div className="flex items-center gap-2 font-mono" style={{ color: "var(--fg-2)" }}>
                    <Terminal className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                    <span>otp-router · route #22</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono num" style={{ color: "var(--green)" }}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--green)" }} />
                    Delivered · 1.8s
                  </span>
                </div>

                <div className="p-6 space-y-5">
                  {/* Route Metadata Row */}
                  <div className="grid grid-cols-3 gap-4 pb-4 border-b" style={{ borderColor: "var(--border)" }}>
                    <div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Service
                      </div>
                      <div className="text-sm font-medium mt-1 inline-flex items-center gap-1.5">
                        <ServiceIcon code="tg" name="Telegram" size={18} />
                        <span>Telegram (tg)</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Country
                      </div>
                      <div className="text-sm font-medium mt-1 inline-flex items-center gap-1.5">
                        <CountryFlag countryCode="187" countryName="United States" size={18} />
                        <span>United States</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Price
                      </div>
                      <div className="text-sm font-mono font-medium mt-1 num" style={{ color: "var(--fg)" }}>
                        ₹15.59
                      </div>
                    </div>
                  </div>

                  {/* Assigned Virtual Number */}
                  <div className="risx-card-2 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Assigned number
                      </div>
                      <div className="text-lg sm:text-xl font-mono font-medium mt-1 num">
                        +1 (415) 890-4312
                      </div>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded text-xs font-mono num border shrink-0"
                      style={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        color: "var(--fg-2)",
                      }}
                    >
                      19:58 left
                    </span>
                  </div>

                  {/* Incoming OTP Signal Packet */}
                  <div
                    className="rounded-lg p-4 border flex flex-wrap items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--bg-deep)",
                      borderColor: "var(--border-2)",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-xs flex items-center gap-2" style={{ color: "var(--muted)" }}>
                        <span>Incoming SMS code</span>
                        <span className="font-mono" style={{ color: "var(--accent-text)" }}>
                          HMAC verified
                        </span>
                      </div>
                      <div
                        className="text-2xl sm:text-3xl font-mono font-semibold tracking-[0.14em] mt-1 num"
                        style={{ color: "var(--primary)" }}
                      >
                        247834
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs space-y-1 num shrink-0" style={{ color: "var(--muted)" }}>
                      <div>1M+ delivered</div>
                      <div style={{ color: "var(--green)" }}>99.9% success</div>
                    </div>
                  </div>

                  {/* Webhook Trace Line */}
                  <div
                    className="px-3.5 py-2.5 rounded-lg border font-mono text-xs flex flex-wrap items-center justify-between gap-2"
                    style={{
                      backgroundColor: "var(--card-2)",
                      borderColor: "var(--border)",
                      color: "var(--fg-2)",
                    }}
                  >
                    <span className="break-all">
                      GET /stubs/handler_api.php?action=getStatusV2
                    </span>
                    <span className="shrink-0 num" style={{ color: "var(--green)" }}>
                      200 OK · auto-refund
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Metric Cells */}
          <div
            className="max-w-7xl mx-auto mt-16 grid grid-cols-2 lg:grid-cols-4 border rounded-xl overflow-hidden"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            {[
              { value: "50K+", label: "Active users" },
              { value: "180+", label: "Countries" },
              { value: "99.9%", label: "Uptime" },
              { value: "24/7", label: "Support" },
            ].map((s, idx) => (
              <div
                key={s.label}
                className={`p-6 ${idx > 0 ? "border-t sm:border-t-0 sm:border-l" : ""}`}
                style={{ borderColor: "var(--border)" }}
              >
                <div className="text-2xl sm:text-3xl font-medium num" style={{ color: "var(--fg)" }}>
                  {s.value}
                </div>
                <div className="text-xs sm:text-sm mt-1" style={{ color: "var(--muted)" }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Popular Services */}
        <section
          id="services"
          className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 border-b risx-defer-section"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
                  Transparent rates
                </span>
                <h2 className="text-3xl font-medium tracking-[-0.02em]">Popular services</h2>
                <p className="text-sm" style={{ color: "var(--fg-2)" }}>
                  Real-time inventory across 2,900+ apps. Create a free account to inspect country
                  stock and operator tiers.
                </p>
              </div>
              <Link
                href="/dashboard"
                className="text-sm font-medium inline-flex items-center gap-1.5 hover:underline"
                style={{ color: "var(--primary)" }}
              >
                Open full catalog <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {popularPreview.map((item) => (
                <Link
                  key={item.code}
                  href="/dashboard"
                  className="risx-card p-5 flex items-center justify-between transition-colors hover:bg-[var(--card-2)]"
                >
                  <div className="flex items-center gap-3.5">
                    <ServiceIcon code={item.code} name={item.name} size={36} />
                    <div>
                      <div className="font-medium text-sm">{item.name}</div>
                      <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                        {item.tag}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-mono font-medium num" style={{ color: "var(--green)" }}>
                      {item.price}
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      Starting from
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 border-b risx-defer-section"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
                Simple process
              </span>
              <h2 className="text-3xl font-medium tracking-[-0.02em]">How it works</h2>
              <p className="text-sm" style={{ color: "var(--fg-2)" }}>
                Receive your verification OTP in four steps.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  step: "01",
                  title: "Choose service",
                  desc: "Pick from 2,900+ platforms including Telegram, WhatsApp, Google, and more.",
                },
                {
                  step: "02",
                  title: "Select country",
                  desc: "Compare live delivery stock, operator tiers, and transparent INR, USD, or EUR pricing.",
                },
                {
                  step: "03",
                  title: "Get your number",
                  desc: "Receive your dedicated temporary number immediately with one click.",
                },
                {
                  step: "04",
                  title: "Receive SMS",
                  desc: "Read your OTP live in the dashboard or pushed straight to your webhook.",
                },
              ].map((s) => (
                <div key={s.step} className="risx-card p-5 space-y-3">
                  <div className="text-xs font-mono num" style={{ color: "var(--primary)" }}>
                    {s.step}
                  </div>
                  <h3 className="font-medium text-base">{s.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Privacy */}
        <section
          className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 border-b risx-defer-section"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
                Security &amp; privacy
              </span>
              <h2 className="text-3xl font-medium tracking-[-0.02em]">Why teams trust RISX-SMS</h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  icon: Lock,
                  title: "Privacy first",
                  desc: "Keep your personal phone number completely private and off third-party databases.",
                },
                {
                  icon: Coins,
                  title: "Anonymous payments",
                  desc: "Top up via UPI or Cryptocurrency with fast wallet credits and automatic refunds.",
                },
                {
                  icon: Activity,
                  title: "High availability",
                  desc: "Redundant multi-provider SMS routing for reliable, low-latency code delivery.",
                },
                {
                  icon: Award,
                  title: "Verified provider",
                  desc: "Compatible REST API, HMAC-SHA256 webhooks, and responsive support.",
                },
              ].map((item) => (
                <div key={item.title} className="risx-card p-5 space-y-3">
                  <item.icon className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                  <h3 className="font-medium text-base">{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Reviews */}
        <section id="reviews" className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 border-b risx-defer-section" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <h2 className="text-3xl font-medium tracking-[-0.02em]">What our users say</h2>
                <div className="inline-flex items-center gap-2 text-sm num" style={{ color: "var(--fg-2)" }}>
                  <Star className="w-4 h-4 fill-current" strokeWidth={1.5} style={{ color: "var(--yellow)" }} />
                  <span>4.9/5 rating based on 2,500+ reviews</span>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {[
                {
                  name: "Alex M.",
                  role: "Automation developer",
                  quote:
                    "Switching to RISX-SMS API took 5 minutes because the /stubs/handler_api.php endpoints match standard formats. Webhooks are fast.",
                },
                {
                  name: "Sarah K.",
                  role: "QA engineer",
                  quote:
                    "We test signup flows across 15 countries daily. Automatic refunds on expired numbers keep our budget completely predictable.",
                },
                {
                  name: "Michael R.",
                  role: "Growth marketer",
                  quote:
                    "Cleanest dashboard I have used—search, operator filter, and sound notifications make managing multiple active OTPs effortless.",
                },
              ].map((r) => (
                <div key={r.name} className="risx-card p-6 flex flex-col justify-between gap-5">
                  <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                    “{r.quote}”
                  </p>
                  <div className="pt-3 border-t flex items-center justify-between" style={{ borderColor: "var(--border)" }}>
                    <div>
                      <div className="font-medium text-sm">{r.name}</div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        {r.role}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5" style={{ color: "var(--yellow)" }}>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" strokeWidth={1.5} />
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 border-b risx-defer-section"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-medium tracking-[-0.02em]">Frequently asked questions</h2>
              <p className="text-sm" style={{ color: "var(--fg-2)" }}>
                Quick answers to common questions. Browse our{" "}
                <Link href="/faq" className="underline" style={{ color: "var(--primary)" }}>
                  Help center
                </Link>{" "}
                for more.
              </p>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-12 px-4 sm:py-16 lg:py-20 sm:px-6 risx-defer-section">
          <div className="max-w-5xl mx-auto risx-banner rounded-2xl p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em]">
                Ready to get started
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
                Create a free RISX-SMS account in seconds and start receiving virtual OTPs via web
                dashboard, Telegram bot, or API.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs" style={{ color: "var(--muted)" }}>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--green)" }} />
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--green)" }} />
                  Instant activation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--green)" }} />
                  Full refund on undelivered SMS
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/register"
                className="risx-btn-primary px-6 h-11 rounded-lg font-medium text-sm inline-flex items-center"
              >
                Create free account
              </Link>
              <Link
                href="/docs"
                className="px-6 h-11 rounded-lg font-medium text-sm border inline-flex items-center transition-colors hover:bg-[var(--card-2)]"
                style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
              >
                Read API docs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
