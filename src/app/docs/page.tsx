"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Key, Terminal, Webhook, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useToast } from "@/components/ToastProvider";

const ENDPOINTS = [
  {
    id: "getNumber",
    title: "getNumber (getNumberV2)",
    desc: "Allocate a virtual number for a service and country.",
    query: "?api_key=YOUR_KEY&action=getNumber&service=tg&country=22&format=json",
    plain: "ACCESS_NUMBER:104:919876543210",
    json: `{
  "status": "OK",
  "order_id": 104,
  "activation_id": 104,
  "number": "+919876543210",
  "service_code": "tg",
  "country_code": "22",
  "price": 15.59,
  "currency": "INR",
  "expires_in": 1200
}`,
  },
  {
    id: "setStatus",
    title: "setStatus",
    desc: "Cancel (-1 or 8), mark ready (1), wait next SMS (3), or complete (6).",
    query: "?api_key=YOUR_KEY&action=setStatus&id=104&status=-1&format=json",
    plain: "ACCESS_CANCEL | ACCESS_READY | ACCESS_RETRY_GET | ACCESS_ACTIVATION",
    json: `{ "status": "OK", "code": "ACCESS_CANCEL" }`,
  },
  {
    id: "getStatus",
    title: "getStatus / getStatusV2",
    desc: "Poll every 5s for received SMS OTP codes.",
    query: "?api_key=YOUR_KEY&action=getStatusV2&id=104",
    plain: "STATUS_WAIT_CODE | STATUS_OK:247834 | STATUS_CANCEL",
    json: `{
  "status": "completed",
  "code": "247834",
  "text": "Your Telegram code is 247834",
  "sms": { "code": "247834", "text": "Your Telegram code is 247834" },
  "activation_id": 104
}`,
  },
  {
    id: "getBalance",
    title: "getBalance",
    desc: "Check current wallet balance in INR.",
    query: "?api_key=YOUR_KEY&action=getBalance&format=json",
    plain: "ACCESS_BALANCE:250.00",
    json: `{ "status": "OK", "balance": 250.00, "currency": "INR" }`,
  },
  {
    id: "regetNumber",
    title: "regetNumber (Multi-SMS)",
    desc: "Re-acquire a completed multi-SMS number.",
    query: "?api_key=YOUR_KEY&action=regetNumber&id=104&format=json",
    plain: "REGET_NUMBER_OK:105:+919876543210",
    json: `{ "status": "OK", "new_order_id": 105, "new_activation_id": 105, "number": "+919876543210", "price": 15.59 }`,
  },
  {
    id: "utility",
    title: "Utility Endpoints",
    desc: "Fetch services, countries, country prices, providers, orders, and active activations.",
    query:
      "?api_key=YOUR_KEY&action=getServicesList | getCountries | getPrices&service=tg | getProviders&service=tg&country=22 | getOrders | getActiveActivations",
    plain: "Always returns JSON",
    json: `{ "status": "OK", "total": 12, "services": { "tg": { "code": "tg", "name": "Telegram", "price": 15.59 } } }`,
  },
];

export default function DocsPage() {
  const { showToast } = useToast();
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://your-risxsms-domain.com");

  useEffect(() => {
    const currentOrigin = window.location.origin;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setOrigin(currentOrigin);
        if (d?.user?.apiKey) setApiKey(d.user.apiKey);
      })
      .catch(() => {
        setOrigin(currentOrigin);
      });
  }, []);

  const baseEndpoint = `${origin}/stubs/handler_api.php`;

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader loggedIn={Boolean(apiKey)} />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 grid lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-2 lg:sticky lg:top-24 h-fit">
          <div className="text-xs font-bold uppercase tracking-wider px-3 pb-1" style={{ color: "var(--muted)" }}>
            API Reference
          </div>
          {[
            { href: "#auth", label: "Authentication" },
            ...ENDPOINTS.map((e) => ({ href: `#${e.id}`, label: e.title })),
            { href: "#webhook", label: "Webhooks (HMAC-SHA256)" },
            { href: "#errors", label: "Error Codes" },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="block px-3 py-2 rounded-lg text-xs font-semibold hover:opacity-80 transition-opacity"
              style={{ color: "var(--muted)" }}
            >
              {link.label}
            </a>
          ))}
        </aside>

        {/* Main Content */}
        <main className="lg:col-span-9 space-y-8 min-w-0">
          <div className="space-y-2">
            <h1 className="text-3xl font-black">RISX-SMS Developer API Docs</h1>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Drop-in SMS-Activate & SastaSMS compatible REST API backed by your RISX-SMS wallet and
              markup rules.
            </p>
          </div>

          {apiKey && (
            <div className="risx-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Key className="w-5 h-5" style={{ color: "var(--primary)" }} />
                <div>
                  <div className="text-xs font-bold">Your Active API Key</div>
                  <code className="text-xs font-mono" style={{ color: "var(--accent-text)" }}>
                    {apiKey.slice(0, 8)}••••••••••{apiKey.slice(-6)}
                  </code>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await navigator.clipboard.writeText(apiKey);
                    showToast("API key copied", "success");
                  }}
                  className="px-3.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Key
                </button>
                <Link
                  href="/dashboard?tab=settings"
                  className="px-3.5 py-1.5 rounded-lg border text-xs font-bold"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
                >
                  Manage in Settings
                </Link>
              </div>
            </div>
          )}

          {/* Auth & Base URL */}
          <section id="auth" className="risx-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <Terminal className="w-5 h-5" style={{ color: "var(--secondary)" }} />
              Base URL & Authentication
            </div>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Send <code>GET</code> (or <code>POST</code>) requests to{" "}
              <code className="px-1.5 py-0.5 rounded" style={{ backgroundColor: "var(--code-bg)" }}>
                {baseEndpoint}
              </code>
              . Pass your key via <code>?api_key=YOUR_KEY</code>,{" "}
              <code>Authorization: Bearer YOUR_KEY</code>, or <code>X-API-Key: YOUR_KEY</code>. Add{" "}
              <code>&amp;format=json</code> for JSON responses (plain text by default).
            </p>
          </section>

          {/* Endpoints */}
          {ENDPOINTS.map((ep) => (
            <section key={ep.id} id={ep.id} className="risx-card p-6 space-y-3">
              <h2 className="text-lg font-extrabold">{ep.title}</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>
                {ep.desc}
              </p>
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
                  Request
                </div>
                <pre
                  className="p-3.5 rounded-xl text-xs font-mono overflow-x-auto"
                  style={{ backgroundColor: "var(--code-bg)", color: "var(--accent-text)" }}
                >
                  GET {baseEndpoint}
                  {ep.query}
                </pre>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase mb-1" style={{ color: "var(--muted)" }}>
                    Plain Text Response
                  </div>
                  <pre
                    className="p-3 rounded-xl text-xs font-mono overflow-x-auto"
                    style={{ backgroundColor: "var(--code-bg)" }}
                  >
                    {ep.plain}
                  </pre>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase mb-1" style={{ color: "var(--muted)" }}>
                    JSON Response (&format=json)
                  </div>
                  <pre
                    className="p-3 rounded-xl text-xs font-mono overflow-x-auto"
                    style={{ backgroundColor: "var(--code-bg)" }}
                  >
                    {ep.json}
                  </pre>
                </div>
              </div>
            </section>
          ))}

          {/* Webhooks */}
          <section id="webhook" className="risx-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <Webhook className="w-5 h-5" style={{ color: "var(--primary)" }} />
              Webhooks (HMAC-SHA256)
            </div>
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              Configure a public <code>https://</code> endpoint in{" "}
              <strong>Dashboard → Settings</strong>. Each incoming SMS sends a JSON{" "}
              <code>POST</code> with an <code>X-Signature</code> hex HMAC-SHA256 digest computed
              over the raw request body using your signing secret.
            </p>
            <pre
              className="p-3.5 rounded-xl text-xs font-mono overflow-x-auto"
              style={{ backgroundColor: "var(--code-bg)" }}
            >{`// Verify X-Signature in Node.js
const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex");
const valid = crypto.timingSafeEqual(Buffer.from(req.headers["x-signature"]), Buffer.from(expected));`}</pre>
          </section>

          {/* Errors */}
          <section id="errors" className="risx-card p-6 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-lg">
              <ShieldAlert className="w-5 h-5" style={{ color: "var(--red)" }} />
              Error Codes
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {[
                ["BAD_KEY", "Missing or invalid API key"],
                ["NO_BALANCE", "Insufficient wallet balance"],
                ["NO_NUMBERS", "No stock available for service/country"],
                ["MAX_PRICE_EXCEEDED", "Upstream price exceeds maxPrice"],
                ["NO_ACTIVATION", "Order ID not found for account"],
                ["EARLY_CANCEL_DENIED", "Wait for cancel_lock countdown before cancelling"],
                ["ALREADY_FINISHED", "Cannot cancel after SMS received"],
                ["UPSTREAM_NOT_CONFIGURED", "Admin has not set SastaSMS upstream key yet"],
              ].map(([code, desc]) => (
                <div key={code} className="risx-card-2 p-3">
                  <code className="font-mono font-bold" style={{ color: "var(--red)" }}>
                    {code}
                  </code>
                  <div className="mt-0.5" style={{ color: "var(--muted)" }}>
                    {desc}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
