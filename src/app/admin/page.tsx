"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Shield,
  Key,
  Save,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Gift,
  Users,
  Wallet,
  ArrowLeft,
  Send,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useToast } from "@/components/ToastProvider";

interface AdminOverview {
  config: {
    siteName: string;
    upstreamApiUrl: string;
    hasUpstreamApiKey: boolean;
    upstreamApiKeyMasked: string;
    markupPercent: number;
    minMarkupInr: number;
    affiliatePercent: number;
    upiId: string;
    upiNote: string;
    cryptoAddress: string;
    cryptoFeePercent: number;
    supportTelegram: string;
    supportWhatsapp: string;
    supportEmail: string;
    serviceNoticesJson: string;
    hasTelegramBotToken: boolean;
    telegramBotTokenMasked: string;
    telegramBotUsername: string;
    telegramAdminIds: string;
    hasTelegramWebhookSecret: boolean;
  };
  upstreamBalance: { ok: boolean; balance?: number; error?: string } | null;
  stats: {
    totalUsers: number;
    pendingDeposits: number;
    paidOrders: number;
    grossRevenue: number;
    upstreamCost: number;
  };
  deposits: Array<{
    id: string;
    method: string;
    amount: number;
    feeAmount: number;
    referenceCode: string;
    status: string;
    createdAt: string;
    user: { name: string; email: string };
  }>;
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    balance: number;
    createdAt: string;
    _count: { orders: number };
  }>;
  giftCodes: Array<{
    id: string;
    code: string;
    amount: number;
    maxUses: number;
    usedCount: number;
    active: boolean;
  }>;
}

export default function AdminPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [loading, setLoading] = useState(true);

  const [upstreamApiUrl, setUpstreamApiUrl] = useState("");
  const [upstreamApiKey, setUpstreamApiKey] = useState("");
  const [markupPercent, setMarkupPercent] = useState(20);
  const [minMarkupInr, setMinMarkupInr] = useState(0);
  const [affiliatePercent, setAffiliatePercent] = useState(5);
  const [upiId, setUpiId] = useState("");
  const [upiNote, setUpiNote] = useState("");
  const [cryptoAddress, setCryptoAddress] = useState("");
  const [cryptoFeePercent, setCryptoFeePercent] = useState(3);
  const [serviceNoticesJson, setServiceNoticesJson] = useState("{}");
  const [telegramBotToken, setTelegramBotToken] = useState("");
  const [telegramBotUsername, setTelegramBotUsername] = useState("");
  const [telegramAdminIds, setTelegramAdminIds] = useState("");
  const [savingTelegram, setSavingTelegram] = useState(false);
  const [saving, setSaving] = useState(false);

  const [creditInputs, setCreditInputs] = useState<Record<string, string>>({});
  const [newGiftCode, setNewGiftCode] = useState("");
  const [newGiftAmount, setNewGiftAmount] = useState(50);
  const newGiftMaxUses = 100;

  const applyAdminData = useCallback((json: AdminOverview) => {
    setData(json);
    setUpstreamApiUrl(json.config.upstreamApiUrl);
    setMarkupPercent(json.config.markupPercent);
    setMinMarkupInr(json.config.minMarkupInr);
    setAffiliatePercent(json.config.affiliatePercent);
    setUpiId(json.config.upiId);
    setUpiNote(json.config.upiNote);
    setCryptoAddress(json.config.cryptoAddress);
    setCryptoFeePercent(json.config.cryptoFeePercent);
    setServiceNoticesJson(json.config.serviceNoticesJson);
    setTelegramBotUsername(json.config.telegramBotUsername || "");
    setTelegramAdminIds(json.config.telegramAdminIds || "");
    setLoading(false);
  }, []);

  const load = useCallback(
    async (checkBalance = false) => {
      const res = await fetch(`/api/admin/overview${checkBalance ? "?checkBalance=1" : ""}`);
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const json = (await res.json()) as AdminOverview;
      applyAdminData(json);
    },
    [applyAdminData]
  );

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then(async (res) => {
        if (!active) return;
        if (res.status === 403 || res.status === 401) {
          setForbidden(true);
          setLoading(false);
          return;
        }
        const json = (await res.json()) as AdminOverview;
        if (active) applyAdminData(json);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyAdminData]);

  async function saveConfig(testConnection = false) {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          upstreamApiUrl,
          ...(upstreamApiKey.trim() ? { upstreamApiKey: upstreamApiKey.trim() } : {}),
          markupPercent: Number(markupPercent),
          minMarkupInr: Number(minMarkupInr),
          affiliatePercent: Number(affiliatePercent),
          upiId,
          upiNote,
          cryptoAddress,
          cryptoFeePercent: Number(cryptoFeePercent),
          serviceNoticesJson,
          testConnection,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to save config", "error");
        return;
      }
      setUpstreamApiKey("");
      if (json.upstreamTest) {
        if (json.upstreamTest.ok) {
          showToast(
            `Connected! SastaSMS Upstream Balance: ₹${Number(json.upstreamTest.balance).toFixed(2)}`,
            "success"
          );
        } else {
          showToast(`Saved, but upstream test failed: ${json.upstreamTest.error}`, "error");
        }
      } else {
        showToast("Admin configuration saved", "success");
      }
      load(testConnection);
    } finally {
      setSaving(false);
    }
  }

  async function saveTelegramBot(registerWebhook: boolean) {
    setSavingTelegram(true);
    try {
      const res = await fetch("/api/admin/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(telegramBotToken.trim() ? { telegramBotToken: telegramBotToken.trim() } : {}),
          telegramBotUsername,
          telegramAdminIds,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Failed to save Telegram settings", "error");
        return;
      }

      if (registerWebhook) {
        const hookRes = await fetch("/api/admin/telegram/webhook", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(telegramBotToken.trim() ? { telegramBotToken: telegramBotToken.trim() } : {}),
          }),
        });
        const hookJson = await hookRes.json();
        if (!hookRes.ok) {
          showToast(hookJson.error || "Webhook registration failed", "error");
          load(false);
          return;
        }
        setTelegramBotToken("");
        showToast(
          `Webhook registered for @${hookJson.botUsername || "bot"}!`,
          "success"
        );
      } else {
        setTelegramBotToken("");
        showToast("Telegram bot settings saved", "success");
      }
      load(false);
    } finally {
      setSavingTelegram(false);
    }
  }

  async function handleDeposit(id: string, action: "APPROVE" | "REJECT") {
    const res = await fetch(`/api/admin/deposits/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Action failed", "error");
      return;
    }
    showToast(`Deposit ${action === "APPROVE" ? "approved & credited" : "rejected"}`, "success");
    load(false);
  }

  async function handleCreditUser(userId: string) {
    const amount = Number(creditInputs[userId]);
    if (!Number.isFinite(amount) || amount === 0) {
      showToast("Enter a non-zero INR amount (positive or negative)", "error");
      return;
    }
    const res = await fetch(`/api/admin/users/${userId}/credit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount, note: "Admin adjustment" }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Failed", "error");
      return;
    }
    setCreditInputs((p) => ({ ...p, [userId]: "" }));
    showToast(`Updated balance to ₹${json.balance.toFixed(2)}`, "success");
    load(false);
  }

  async function createGiftCode(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/gift-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newGiftCode,
        amount: Number(newGiftAmount),
        maxUses: Number(newGiftMaxUses),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "Failed to create gift code", "error");
      return;
    }
    setNewGiftCode("");
    showToast(`Gift code ${json.giftCode.code} created`, "success");
    load(false);
  }

  async function toggleGiftCode(toggleId: string) {
    await fetch("/api/admin/gift-codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleId }),
    });
    load(false);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="risx-card p-6 text-sm font-semibold">Loading Admin Panel...</div>
      </div>
    );
  }

  if (forbidden || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="risx-card p-8 max-w-md w-full text-center space-y-4">
          <Shield className="w-10 h-10 mx-auto" style={{ color: "var(--red)" }} />
          <h1 className="text-xl font-extrabold">Admin Access Required</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Please sign in with an administrator account to access this page.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/login" className="risx-btn-primary px-5 py-2 rounded-xl text-sm font-bold">
              Log In
            </Link>
            <Link
              href="/dashboard"
              className="px-5 py-2 rounded-xl border text-sm font-semibold"
              style={{ borderColor: "var(--border)" }}
            >
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const netProfit = Math.round((data.stats.grossRevenue - data.stats.upstreamCost) * 100) / 100;

  return (
    <div className="min-h-screen flex flex-col">
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo href="/" />
            <span
              className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1"
              style={{
                backgroundColor: "color-mix(in srgb, var(--primary) 18%, transparent)",
                color: "var(--primary)",
              }}
            >
              <Shield className="w-3.5 h-3.5" /> Admin Control Panel
            </span>
          </div>
          <Link
            href="/dashboard"
            className="px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[
            { label: "Total Users", value: data.stats.totalUsers },
            { label: "Pending Deposits", value: data.stats.pendingDeposits },
            { label: "Paid Orders", value: data.stats.paidOrders },
            { label: "Gross Revenue", value: `₹${data.stats.grossRevenue.toFixed(2)}` },
            { label: "Est. Profit Margin", value: `₹${netProfit.toFixed(2)}` },
          ].map((s) => (
            <div key={s.label} className="risx-card p-4">
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {s.label}
              </div>
              <div className="text-xl font-black mt-1">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Upstream SastaSMS API & Pricing */}
        <div className="risx-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Key className="w-5 h-5" style={{ color: "var(--primary)" }} />
              <h2 className="text-lg font-extrabold">Upstream SastaSMS API & Pricing</h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span
                className="px-2.5 py-1 rounded-full font-bold"
                style={{
                  backgroundColor: data.config.hasUpstreamApiKey
                    ? "color-mix(in srgb, var(--green) 16%, transparent)"
                    : "color-mix(in srgb, var(--yellow) 16%, transparent)",
                  color: data.config.hasUpstreamApiKey ? "var(--green)" : "var(--yellow)",
                }}
              >
                {data.config.hasUpstreamApiKey
                  ? `Key Configured (${data.config.upstreamApiKeyMasked})`
                  : "No Upstream Key Set"}
              </span>
              {data.upstreamBalance && (
                <span className="font-bold">
                  {data.upstreamBalance.ok
                    ? `Upstream Balance: ₹${Number(data.upstreamBalance.balance).toFixed(2)}`
                    : `Error: ${data.upstreamBalance.error}`}
                </span>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Upstream API Endpoint
              </label>
              <input
                type="url"
                value={upstreamApiUrl}
                onChange={(e) => setUpstreamApiUrl(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                SastaSMS API Key (leave blank to keep current)
              </label>
              <input
                type="password"
                value={upstreamApiKey}
                onChange={(e) => setUpstreamApiKey(e.target.value)}
                placeholder="Paste your SastaSMS api_key (stp_...)"
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Reseller Markup (%) — WhatsApp &amp; Telegram only
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl border text-sm"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  Min Markup (₹)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={minMarkupInr}
                  onChange={(e) => setMinMarkupInr(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border text-sm"
                  style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  Affiliate Rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={affiliatePercent}
                  onChange={(e) => setAffiliatePercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border text-sm"
                  style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                UPI ID (shown in Deposit Modal)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Crypto USDT (TRC20) Address
              </label>
              <input
                type="text"
                value={cryptoAddress}
                onChange={(e) => setCryptoAddress(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Service Notices JSON (e.g. {`{"tg": "Use Telegram X for best delivery"}`})
              </label>
              <textarea
                rows={2}
                value={serviceNoticesJson}
                onChange={(e) => setServiceNoticesJson(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-xs font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={saving}
              onClick={() => saveConfig(false)}
              className="risx-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Configuration
            </button>
            <button
              disabled={saving}
              onClick={() => saveConfig(true)}
              className="px-5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              <RefreshCw className="w-4 h-4" /> Save & Test Upstream Balance
            </button>
          </div>
        </div>

        {/* Telegram Bot Configuration */}
        <div className="risx-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Send className="w-5 h-5" style={{ color: "var(--primary)" }} />
              <h2 className="text-lg font-extrabold">Telegram Bot</h2>
            </div>
            <span
              className="px-2.5 py-1 rounded-full text-xs font-bold"
              style={{
                backgroundColor: data.config.hasTelegramBotToken
                  ? "color-mix(in srgb, var(--green) 16%, transparent)"
                  : "color-mix(in srgb, var(--yellow) 16%, transparent)",
                color: data.config.hasTelegramBotToken ? "var(--green)" : "var(--yellow)",
              }}
            >
              {data.config.hasTelegramBotToken
                ? `Bot Token Set (${data.config.telegramBotTokenMasked})`
                : "Bot Token Not Set"}
            </span>
          </div>

          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Create a bot via @BotFather, paste the token below, add your numeric Telegram ID (send <code>/myid</code> to your bot to check), and click <b>Save &amp; Register Webhook</b> on your HTTPS Vercel domain.
          </p>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Bot Token (leave blank to keep current)
              </label>
              <input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="123456:ABC-DEF..."
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Bot Username (for referral links)
              </label>
              <input
                type="text"
                value={telegramBotUsername}
                onChange={(e) => setTelegramBotUsername(e.target.value)}
                placeholder="RISXSMSBot"
                className="w-full px-3.5 py-2 rounded-xl border text-sm"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                Admin Telegram IDs (comma-separated)
              </label>
              <input
                type="text"
                value={telegramAdminIds}
                onChange={(e) => setTelegramAdminIds(e.target.value)}
                placeholder="123456789, 987654321"
                className="w-full px-3.5 py-2 rounded-xl border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={savingTelegram}
              onClick={() => saveTelegramBot(false)}
              className="px-5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              <Save className="w-4 h-4" /> Save Bot Settings
            </button>
            <button
              disabled={savingTelegram}
              onClick={() => saveTelegramBot(true)}
              className="risx-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Save & Register Webhook
            </button>
          </div>
        </div>

        {/* Deposit Requests */}
        <div className="risx-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5" style={{ color: "var(--secondary)" }} />
            <h2 className="text-lg font-extrabold">Deposit Requests</h2>
          </div>

          {data.deposits.length === 0 ? (
            <div className="text-sm py-4" style={{ color: "var(--muted)" }}>
              No deposit requests submitted yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.deposits.map((d) => (
                <div
                  key={d.id}
                  className="risx-card-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm">
                      {d.user.name} ({d.user.email}) — ₹{d.amount.toFixed(2)} via {d.method}
                    </div>
                    <div style={{ color: "var(--muted)" }}>
                      Ref: <code className="font-mono">{d.referenceCode}</code> ·{" "}
                      {new Date(d.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {d.status === "PENDING" ? (
                      <>
                        <button
                          onClick={() => handleDeposit(d.id, "APPROVE")}
                          className="px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: "color-mix(in srgb, var(--green) 18%, transparent)",
                            color: "var(--green)",
                          }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => handleDeposit(d.id, "REJECT")}
                          className="px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{
                            backgroundColor: "color-mix(in srgb, var(--red) 18%, transparent)",
                            color: "var(--red)",
                          }}
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="font-bold">{d.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Gift Codes & Users */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="risx-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Gift className="w-5 h-5" style={{ color: "var(--primary)" }} />
              <h2 className="text-lg font-extrabold">Gift Codes</h2>
            </div>

            <form onSubmit={createGiftCode} className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="CODE50"
                value={newGiftCode}
                onChange={(e) => setNewGiftCode(e.target.value)}
                className="px-3 py-2 rounded-xl border text-xs uppercase"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Amount ₹"
                value={newGiftAmount}
                onChange={(e) => setNewGiftAmount(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border text-xs"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <button type="submit" className="risx-btn-primary rounded-xl text-xs font-bold cursor-pointer">
                Create ({newGiftMaxUses} max)
              </button>
            </form>

            <div className="space-y-2">
              {data.giftCodes.map((g) => (
                <div
                  key={g.id}
                  className="risx-card-2 p-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <code className="font-mono font-bold">{g.code}</code> · ₹{g.amount.toFixed(2)} ·{" "}
                    <span style={{ color: "var(--muted)" }}>
                      {g.usedCount}/{g.maxUses} used
                    </span>
                  </div>
                  <button
                    onClick={() => toggleGiftCode(g.id)}
                    className="px-2.5 py-1 rounded border font-bold cursor-pointer"
                    style={{
                      borderColor: "var(--border)",
                      color: g.active ? "var(--green)" : "var(--red)",
                    }}
                  >
                    {g.active ? "Active" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="risx-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" style={{ color: "var(--secondary)" }} />
              <h2 className="text-lg font-extrabold">Users & Manual Credit</h2>
            </div>
            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="risx-card-2 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold">
                      {u.name} <span style={{ color: "var(--muted)" }}>({u.role})</span>
                    </div>
                    <div style={{ color: "var(--muted)" }}>
                      {u.email} · {u._count.orders} orders ·{" "}
                      <strong style={{ color: "var(--green)" }}>₹{u.balance.toFixed(2)}</strong>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="+/- ₹"
                      value={creditInputs[u.id] || ""}
                      onChange={(e) =>
                        setCreditInputs((p) => ({ ...p, [u.id]: e.target.value }))
                      }
                      className="w-20 px-2 py-1 rounded-lg border text-xs"
                      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--fg)" }}
                    />
                    <button
                      onClick={() => handleCreditUser(u.id)}
                      className="px-2.5 py-1 rounded-lg border font-bold cursor-pointer"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
