import Link from "next/link";
import {
  Zap,
  Globe,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Star,
  Lock,
  Coins,
  Activity,
  Award,
  ArrowRight,
  MessageSquare,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { FaqAccordion } from "@/components/LandingInteractive";

const POPULAR_PREVIEW = [
  { code: "ig", name: "Instagram + Threads", price: "₹8.65", tag: "SINGLE OTP" },
  { code: "tg", name: "Telegram", price: "₹15.59", tag: "MULTI OTP" },
  { code: "go", name: "Google / Gmail", price: "₹11.40", tag: "SINGLE OTP" },
  { code: "wa", name: "WhatsApp", price: "₹43.25", tag: "SINGLE OTP" },
  { code: "fb", name: "Facebook", price: "₹10.08", tag: "SINGLE OTP" },
  { code: "ds", name: "Discord", price: "₹11.76", tag: "SINGLE OTP" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden py-16 sm:py-24 px-4 sm:px-6">
          <div
            className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[360px] rounded-full blur-3xl opacity-20"
            style={{ background: "var(--gradient-btn)" }}
          />
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center relative">
            <div className="lg:col-span-7 space-y-6">
              <div
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold"
                style={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                }}
              >
                <span>Trusted by 50,000+ users</span>
                <span className="flex items-center gap-0.5 text-amber-400">
                  ★★★★★
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.08]">
                Instant SMS{" "}
                <span
                  className="bg-clip-text text-transparent"
                  style={{ backgroundImage: "var(--gradient-btn)" }}
                >
                  Verification
                </span>
              </h1>

              <p
                className="text-base sm:text-lg max-w-xl leading-relaxed"
                style={{ color: "var(--muted)" }}
              >
                Get instant virtual phone numbers from 180+ countries for OTP verification.
                Private, developer-friendly API, and automatic full refunds if no SMS arrives.
              </p>

              {/* 2x2 Feature Mini Cards */}
              <div className="grid grid-cols-2 gap-3 max-w-lg">
                {[
                  { icon: Zap, title: "Instant Delivery", sub: "OTP codes in seconds" },
                  { icon: Globe, title: "180+ Countries", sub: "2,900+ global apps" },
                  { icon: ShieldCheck, title: "100% Private", sub: "No personal SIM needed" },
                  { icon: Clock, title: "24/7 Available", sub: "Automated API & web" },
                ].map((f) => (
                  <div key={f.title} className="risx-card p-3.5 flex items-center gap-3">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--primary) 16%, transparent)",
                        color: "var(--primary)",
                      }}
                    >
                      <f.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">{f.title}</div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        {f.sub}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="risx-btn-primary px-6 py-3 rounded-xl font-bold text-sm inline-flex items-center gap-2"
                >
                  Get Started Free <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/#how-it-works"
                  className="px-6 py-3 rounded-xl font-semibold text-sm border transition-colors"
                  style={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                  }}
                >
                  How It Works
                </Link>
              </div>

              <div
                className="flex flex-wrap items-center gap-5 text-xs font-medium"
                style={{ color: "var(--muted)" }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--green)" }} />
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--green)" }} />
                  Instant activation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "var(--green)" }} />
                  Secure & anonymous
                </span>
              </div>
            </div>

            {/* Mock SMS Preview Card */}
            <div className="lg:col-span-5">
              <div
                className="risx-card p-6 space-y-5"
                style={{ boxShadow: "var(--shadow-glow)" }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white"
                      style={{ background: "var(--gradient-btn)" }}
                    >
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold">Live OTP Receiver</div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Telegram • United States
                      </div>
                    </div>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--green) 16%, transparent)",
                      color: "var(--green)",
                    }}
                  >
                    ● Delivered
                  </span>
                </div>

                <div className="risx-card-2 p-4 space-y-2">
                  <div className="text-xs uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Assigned Virtual Number
                  </div>
                  <div className="text-xl font-mono font-bold tracking-wide">+1 (555) 123-4567</div>
                </div>

                <div
                  className="rounded-xl p-4 border flex items-center justify-between"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--primary) 10%, var(--card-2))",
                    borderColor: "color-mix(in srgb, var(--primary) 35%, transparent)",
                  }}
                >
                  <div>
                    <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                      Received Verification Code
                    </div>
                    <div
                      className="text-2xl font-mono font-black tracking-widest mt-0.5"
                      style={{ color: "var(--primary)" }}
                    >
                      247834
                    </div>
                  </div>
                  <span
                    className="px-3 py-1.5 rounded-lg text-xs font-bold"
                    style={{ backgroundColor: "var(--card)", border: "1px solid var(--border)" }}
                  >
                    1.8s
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="risx-card-2 p-3 text-center">
                    <div className="text-lg font-extrabold" style={{ color: "var(--green)" }}>
                      99.9%
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      Success Rate
                    </div>
                  </div>
                  <div className="risx-card-2 p-3 text-center">
                    <div className="text-lg font-extrabold" style={{ color: "var(--secondary)" }}>
                      1M+
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      Numbers Delivered
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Stat Cards */}
          <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
            {[
              { value: "50K+", label: "Active Users" },
              { value: "180+", label: "Countries" },
              { value: "99.9%", label: "Uptime" },
              { value: "24/7", label: "Support" },
            ].map((s) => (
              <div key={s.label} className="risx-card p-5 text-center">
                <div className="text-2xl sm:text-3xl font-black" style={{ color: "var(--primary)" }}>
                  {s.value}
                </div>
                <div className="text-xs sm:text-sm mt-1 font-medium" style={{ color: "var(--muted)" }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Pricing Preview */}
        <section
          id="services"
          className="py-16 px-4 sm:px-6 border-t"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <span
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: "var(--primary)" }}
              >
                Transparent Rates
              </span>
              <h2 className="text-3xl font-extrabold">Popular Services</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Real-time inventory across 2,900+ apps. Create a free account to browse all countries
                and operators.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {POPULAR_PREVIEW.map((item) => (
                <Link
                  key={item.code}
                  href="/dashboard"
                  className="risx-card p-4 flex items-center justify-between hover:translate-y-[-2px] transition-transform"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase text-white"
                      style={{ background: "var(--gradient-btn)" }}
                    >
                      {item.code}
                    </div>
                    <div>
                      <div className="font-bold text-sm">{item.name}</div>
                      <span
                        className="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: "var(--card-2)",
                          color: "var(--secondary)",
                        }}
                      >
                        {item.tag}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-extrabold" style={{ color: "var(--green)" }}>
                      {item.price}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                      Starting from
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 px-4 sm:px-6 border-t" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <span
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: "var(--primary)" }}
              >
                Simple Process
              </span>
              <h2 className="text-3xl font-extrabold">How It Works</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Receive your verification OTP in four quick steps.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  step: "1",
                  title: "Choose Service",
                  desc: "Pick from 2,900+ platforms including Telegram, WhatsApp, Google, and more.",
                },
                {
                  step: "2",
                  title: "Select Country",
                  desc: "Compare live delivery stock, operator tiers, and transparent INR/USD/EUR pricing.",
                },
                {
                  step: "3",
                  title: "Get Your Number",
                  desc: "Receive your dedicated temporary number instantly with one click.",
                },
                {
                  step: "4",
                  title: "Receive SMS",
                  desc: "Watch your OTP arrive live in the dashboard or pushed straight to your webhook.",
                },
              ].map((s) => (
                <div key={s.step} className="risx-card p-5 space-y-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm text-white"
                    style={{ background: "var(--gradient-btn)" }}
                  >
                    {s.step}
                  </div>
                  <h3 className="font-bold text-base">{s.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    {s.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Security & Privacy */}
        <section
          className="py-16 px-4 sm:px-6 border-t"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span
                className="text-xs font-bold uppercase tracking-widest"
                style={{ color: "var(--primary)" }}
              >
                Security & Privacy
              </span>
              <h2 className="text-3xl font-extrabold">Why Trust RISX-SMS</h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: Lock,
                  title: "Privacy First",
                  desc: "Keep your personal phone number completely private and off third-party databases.",
                },
                {
                  icon: Coins,
                  title: "Anonymous Payments",
                  desc: "Top up via UPI or Cryptocurrency with fast wallet credits and auto-refunds.",
                },
                {
                  icon: Activity,
                  title: "99.9% Uptime",
                  desc: "Redundant multi-provider SMS routing for reliable, low-latency code delivery.",
                },
                {
                  icon: Award,
                  title: "Verified Provider",
                  desc: "Compatible REST API, HMAC-SHA256 webhooks, and dedicated support.",
                },
              ].map((item) => (
                <div key={item.title} className="risx-card p-5 space-y-3">
                  <item.icon className="w-6 h-6" style={{ color: "var(--secondary)" }} />
                  <h3 className="font-bold text-base">{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {[
                { title: "SSL Secured", sub: "256-bit encryption" },
                { title: "Verified", sub: "50,000+ users" },
                { title: "99.9% Uptime", sub: "High availability" },
              ].map((b) => (
                <div key={b.title} className="risx-card p-4 text-center">
                  <div className="font-bold text-sm">{b.title}</div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {b.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Reviews */}
        <section id="reviews" className="py-16 px-4 sm:px-6 border-t" style={{ borderColor: "var(--border)" }}>
          <div className="max-w-7xl mx-auto space-y-10">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold">What Our Users Say</h2>
              <div className="inline-flex items-center gap-2 text-sm font-semibold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>4.9/5 Rating Based on 2,500+ reviews</span>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-5">
              {[
                {
                  name: "Alex M.",
                  role: "Automation Developer",
                  quote:
                    "Switching to RISX-SMS API took 5 minutes because the /stubs/handler_api.php endpoints match standard formats. Webhooks are super fast.",
                },
                {
                  name: "Sarah K.",
                  role: "QA Engineer",
                  quote:
                    "We test signup flows across 15 countries daily. Instant auto-refunds on expired numbers keep our budget completely predictable.",
                },
                {
                  name: "Michael R.",
                  role: "Growth Marketer",
                  quote:
                    "Cleanest dashboard I have used—search, operator filter, and sound notifications make managing multiple active OTPs effortless.",
                },
              ].map((r) => (
                <div key={r.name} className="risx-card p-6 space-y-3">
                  <div className="text-amber-400 text-sm">★★★★★</div>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    “{r.quote}”
                  </p>
                  <div className="pt-1">
                    <div className="font-bold text-sm">{r.name}</div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {r.role}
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
          className="py-16 px-4 sm:px-6 border-t"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--bg-alt)" }}
        >
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-extrabold">Frequently Asked Questions</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                Quick answers to common questions. Browse our full{" "}
                <Link href="/faq" className="underline" style={{ color: "var(--primary)" }}>
                  Help Center
                </Link>{" "}
                for more.
              </p>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-16 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto risx-banner rounded-3xl p-8 sm:p-12 text-center text-white space-y-5 shadow-2xl">
            <h2 className="text-3xl sm:text-4xl font-black">Ready to Get Started?</h2>
            <p className="text-sm sm:text-base text-white/85 max-w-xl mx-auto">
              Create your free RISX-SMS account in seconds and start receiving virtual OTPs via web
              dashboard or API.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/register"
                className="px-7 py-3 rounded-xl font-bold text-sm bg-white text-slate-900 hover:bg-slate-100 transition-colors"
              >
                Create Free Account
              </Link>
              <Link
                href="/docs"
                className="px-7 py-3 rounded-xl font-bold text-sm border border-white/30 bg-white/10 hover:bg-white/20 transition-colors"
              >
                Read API Docs
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
