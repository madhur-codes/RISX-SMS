"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Key, Terminal, Webhook, ShieldAlert, Check } from "lucide-react";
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
    desc: "Poll every 5 seconds for received SMS OTP codes.",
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
    title: "Utility endpoints",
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
  const [origin, setOrigin] = useState("https://risxsms.pro");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const currentOrigin = window.location.origin;
    fetch("/api/auth/me?optional=1")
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

  async function copyCode(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
    showToast("Copied to clipboard", "success");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader loggedIn={Boolean(apiKey)} />

      <div className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 grid lg:grid-cols-12 gap-8">
        {/* Sidebar (below content on mobile so h1 stays above the fold) */}
        <aside className="order-2 lg:order-1 lg:col-span-3 space-y-1 lg:sticky lg:top-24 h-fit">
          <div className="text-xs font-medium px-3 pb-2" style={{ color: "var(--muted)" }}>
            API reference
          </div>
          {[
            { href: "#auth", label: "Authentication" },
            ...ENDPOINTS.map((e) => ({ href: `#${e.id}`, label: e.title })),
            { href: "#webhook", label: "Webhooks (HMAC-SHA256)" },
            { href: "#errors", label: "Error codes" },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="block px-3 h-9 leading-9 rounded-lg text-xs hover:bg-[var(--card-2)] transition-colors truncate"
              style={{ color: "var(--fg-2)" }}
            >
              {link.label}
            </a>
          ))}
        </aside>

        {/* Main Content */}
        <main className="order-1 lg:order-2 lg:col-span-9 space-y-6 min-w-0">
          <div className="space-y-2">
            <h1 className="text-3xl font-medium tracking-[-0.02em]">RISX-SMS Developer API</h1>
            <p className="text-sm" style={{ color: "var(--fg-2)" }}>
              SMS-Activate compatible REST endpoints backed by your RISX-SMS wallet and webhook
              pipeline.
            </p>
          </div>

          {apiKey && (
            <div className="risx-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Key className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
                <div className="min-w-0">
                  <div className="text-xs font-medium">Your active API key</div>
                  <code className="text-xs font-mono truncate block" style={{ color: "var(--accent-text)" }}>
                    {apiKey.slice(0, 8)}••••••••••{apiKey.slice(-6)}
                  </code>
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => copyCode("apikey", apiKey)}
                  className="px-3.5 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hover)]"
                  style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
                >
                  {copiedId === "apikey" ? (
                    <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  )}
                  Copy key
                </button>
                <Link
                  href="/dashboard?tab=settings"
                  className="px-3.5 h-8 rounded-lg border text-xs font-medium inline-flex items-center hover:bg-[var(--card-hover)]"
                  style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
                >
                  Manage in settings
                </Link>
              </div>
            </div>
          )}

          {/* Auth & Base URL */}
          <section id="auth" className="risx-panel p-6 space-y-3">
            <div className="flex items-center gap-2 font-medium text-base">
              <Terminal className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              Base URL &amp; authentication
            </div>
            <div
              className="p-3 rounded-lg border flex items-center justify-between gap-2"
              style={{ backgroundColor: "var(--code-bg)", borderColor: "var(--border)" }}
            >
              <code className="text-xs font-mono break-all" style={{ color: "var(--accent-text)" }}>
                {baseEndpoint}
              </code>
              <button
                onClick={() => copyCode("base-url", baseEndpoint)}
                className="px-2.5 h-7 rounded border text-xs font-medium shrink-0 cursor-pointer hover:bg-[var(--card-2)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
              >
                {copiedId === "base-url" ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
              Send <code className="font-mono text-xs">GET</code> or{" "}
              <code className="font-mono text-xs">POST</code> requests with{" "}
              <code className="font-mono text-xs">?api_key=YOUR_KEY</code>,{" "}
              <code className="font-mono text-xs">Authorization: Bearer YOUR_KEY</code>, or{" "}
              <code className="font-mono text-xs">X-API-Key: YOUR_KEY</code>. Append{" "}
              <code className="font-mono text-xs">&amp;format=json</code> for JSON responses (plain
              text by default).
            </p>
          </section>

          {/* Endpoints */}
          {ENDPOINTS.map((ep) => {
            const reqText = `GET ${baseEndpoint}${ep.query}`;
            return (
              <section key={ep.id} id={ep.id} className="risx-panel p-6 space-y-3">
                <h2 className="text-base font-medium">{ep.title}</h2>
                <p className="text-sm" style={{ color: "var(--fg-2)" }}>
                  {ep.desc}
                </p>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                      Request
                    </span>
                    <button
                      onClick={() => copyCode(`${ep.id}-req`, reqText)}
                      className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:underline"
                      style={{ color: "var(--primary)" }}
                    >
                      {copiedId === `${ep.id}-req` ? (
                        <Check className="w-3 h-3" strokeWidth={1.5} />
                      ) : (
                        <Copy className="w-3 h-3" strokeWidth={1.5} />
                      )}
                      {copiedId === `${ep.id}-req` ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre
                    className="p-3.5 rounded-lg border text-xs font-mono overflow-x-auto"
                    style={{
                      backgroundColor: "var(--code-bg)",
                      borderColor: "var(--border)",
                      color: "var(--accent-text)",
                    }}
                  >
                    {reqText}
                  </pre>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    <div className="text-xs mb-1" style={{ color: "var(--muted)" }}>
                      Plain text response
                    </div>
                    <pre
                      className="p-3 rounded-lg border text-xs font-mono overflow-x-auto"
                      style={{ backgroundColor: "var(--code-bg)", borderColor: "var(--border)" }}
                    >
                      {ep.plain}
                    </pre>
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs mb-1" style={{ color: "var(--muted)" }}>
                      JSON response (&amp;format=json)
                    </div>
                    <pre
                      className="p-3 rounded-lg border text-xs font-mono overflow-x-auto"
                      style={{ backgroundColor: "var(--code-bg)", borderColor: "var(--border)" }}
                    >
                      {ep.json}
                    </pre>
                  </div>
                </div>
              </section>
            );
          })}

          {/* Webhooks */}
          <section id="webhook" className="risx-panel p-6 space-y-3">
            <div className="flex items-center gap-2 font-medium text-base">
              <Webhook className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              Webhooks (HMAC-SHA256)
            </div>
            <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
              Configure a public <code className="font-mono text-xs">https://</code> endpoint in
              Dashboard settings. Each incoming SMS sends a JSON{" "}
              <code className="font-mono text-xs">POST</code> with an{" "}
              <code className="font-mono text-xs">X-Signature</code> hex HMAC-SHA256 digest computed
              over the raw request body using your signing secret.
            </p>
            <pre
              className="p-3.5 rounded-lg border text-xs font-mono overflow-x-auto"
              style={{ backgroundColor: "var(--code-bg)", borderColor: "var(--border)" }}
            >{`// Verify X-Signature in Node.js
const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex");
const valid = crypto.timingSafeEqual(Buffer.from(req.headers["x-signature"]), Buffer.from(expected));`}</pre>
          </section>

          {/* Errors */}
          <section id="errors" className="risx-panel p-6 space-y-3">
            <div className="flex items-center gap-2 font-medium text-base">
              <ShieldAlert className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              Error codes
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {[
                ["BAD_KEY", "Missing or invalid API key"],
                ["NO_BALANCE", "Insufficient wallet balance"],
                ["NO_NUMBERS", "No stock available for service or country"],
                ["MAX_PRICE_EXCEEDED", "Available route price exceeds maxPrice"],
                ["NO_ACTIVATION", "Order ID not found for account"],
                ["EARLY_CANCEL_DENIED", "Wait for cancel_lock countdown before cancelling"],
                ["ALREADY_FINISHED", "Cannot cancel after SMS received"],
                ["OPERATION_NOT_AVAILABLE", "Service route is temporarily unavailable"],
              ].map(([code, desc]) => (
                <div key={code} className="risx-card-2 p-3">
                  <code className="font-mono font-medium" style={{ color: "var(--red)" }}>
                    {code}
                  </code>
                  <div className="mt-1" style={{ color: "var(--fg-2)" }}>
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
