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
  Copy,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { AdminSkeleton } from "@/components/LoadingScreen";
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
  const [userSearch, setUserSearch] = useState("");
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [resettingUserId, setResettingUserId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    userEmail: string;
    mode: "temp_password" | "link";
    temporaryPassword?: string;
    resetUrl?: string;
    sentViaTelegram?: boolean;
  } | null>(null);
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
    async (checkBalance = false, searchOverride?: string) => {
      const params = new URLSearchParams();
      if (checkBalance) params.set("checkBalance", "1");
      const q = (searchOverride !== undefined ? searchOverride : userSearch).trim();
      if (q) params.set("userSearch", q);
      const qs = params.toString();
      const res = await fetch(`/api/admin/overview${qs ? `?${qs}` : ""}`);
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        setLoading(false);
        return;
      }
      const json = (await res.json()) as AdminOverview;
      applyAdminData(json);
    },
    [applyAdminData, userSearch]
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

  async function handleResetUserPassword(userId: string, mode: "temp_password" | "link") {
    setResettingUserId(`${userId}:${mode}`);
    try {
      const res = await fetch(`/api/admin/users/${userId}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "Password reset failed", "error");
        return;
      }
      setResetResult({
        userEmail: json.userEmail,
        mode: json.mode,
        temporaryPassword: json.temporaryPassword,
        resetUrl: json.resetUrl,
        sentViaTelegram: json.sentViaTelegram,
      });
      if (json.mode === "temp_password") {
        showToast(`Temporary password set for ${json.userEmail}`, "success");
      } else {
        showToast(
          json.sentViaTelegram
            ? "Reset link created and sent via Telegram"
            : "Reset link created — copy and share with user",
          "success"
        );
      }
    } catch {
      showToast("Network error resetting password", "error");
    } finally {
      setResettingUserId(null);
    }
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
    return <AdminSkeleton />;
  }

  if (forbidden || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="risx-panel p-8 max-w-md w-full text-center space-y-4">
          <Shield className="w-8 h-8 mx-auto" strokeWidth={1.5} style={{ color: "var(--red)" }} />
          <h1 className="text-xl font-medium">Admin access required</h1>
          <p className="text-sm" style={{ color: "var(--fg-2)" }}>
            Sign in with an administrator account to access this page.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/login" className="risx-btn-primary px-5 h-9 rounded-lg text-sm font-medium inline-flex items-center">
              Log in
            </Link>
            <Link
              href="/dashboard"
              className="px-5 h-9 rounded-lg border text-sm font-medium inline-flex items-center hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--border-2)" }}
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
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <BrandLogo href="/" />
            <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
              · Admin control
            </span>
          </div>
          <Link
            href="/dashboard"
            className="px-3.5 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--card-2)]"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} /> Back to dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          {[
            { label: "Total users", value: data.stats.totalUsers },
            { label: "Pending deposits", value: data.stats.pendingDeposits },
            { label: "Paid orders", value: data.stats.paidOrders },
            { label: "Gross revenue", value: `₹${data.stats.grossRevenue.toFixed(2)}` },
            { label: "Est. profit margin", value: `₹${netProfit.toFixed(2)}` },
          ].map((s) => (
            <div key={s.label} className="risx-card p-4">
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {s.label}
              </div>
              <div className="text-xl font-mono font-medium mt-1 num">{s.value}</div>
            </div>
          ))}
        </div>

        {/* Upstream SastaSMS API & Pricing */}
        <div className="risx-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Key className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <h2 className="text-base font-medium">Upstream API &amp; pricing</h2>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span
                style={{
                  color: data.config.hasUpstreamApiKey ? "var(--green)" : "var(--yellow)",
                }}
              >
                {data.config.hasUpstreamApiKey
                  ? `Key set (${data.config.upstreamApiKeyMasked})`
                  : "No upstream key"}
              </span>
              {data.upstreamBalance && (
                <span className="num">
                  {data.upstreamBalance.ok
                    ? `Balance ₹${Number(data.upstreamBalance.balance).toFixed(2)}`
                    : `Error: ${data.upstreamBalance.error}`}
                </span>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Upstream API endpoint
              </label>
              <input
                type="url"
                value={upstreamApiUrl}
                onChange={(e) => setUpstreamApiUrl(e.target.value)}
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                SastaSMS API key (leave blank to keep current)
              </label>
              <input
                type="password"
                value={upstreamApiKey}
                onChange={(e) => setUpstreamApiKey(e.target.value)}
                placeholder="Paste your SastaSMS api_key"
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Reseller markup (%) — WhatsApp &amp; Telegram only
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value))}
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono num"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                  Min markup (₹)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={minMarkupInr}
                  onChange={(e) => setMinMarkupInr(Number(e.target.value))}
                  className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono num"
                  style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                  Affiliate rate (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={affiliatePercent}
                  onChange={(e) => setAffiliatePercent(Number(e.target.value))}
                  className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono num"
                  style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                UPI ID (shown in deposit modal)
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Crypto USDT (TRC20) address
              </label>
              <input
                type="text"
                value={cryptoAddress}
                onChange={(e) => setCryptoAddress(e.target.value)}
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Service notices JSON
              </label>
              <textarea
                rows={2}
                value={serviceNoticesJson}
                onChange={(e) => setServiceNoticesJson(e.target.value)}
                className="w-full p-3.5 rounded-lg border text-xs font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={saving}
              onClick={() => saveConfig(false)}
              className="risx-btn-primary px-5 h-9 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" strokeWidth={1.5} /> Save configuration
            </button>
            <button
              disabled={saving}
              onClick={() => saveConfig(true)}
              className="px-5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hover)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
            >
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} /> Save &amp; test balance
            </button>
          </div>
        </div>

        {/* Telegram Bot Configuration */}
        <div className="risx-panel p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <h2 className="text-base font-medium">Telegram bot</h2>
            </div>
            <span
              className="text-xs font-mono"
              style={{
                color: data.config.hasTelegramBotToken ? "var(--green)" : "var(--yellow)",
              }}
            >
              {data.config.hasTelegramBotToken
                ? `Token set (${data.config.telegramBotTokenMasked})`
                : "Bot token not set"}
            </span>
          </div>

          <p className="text-xs leading-relaxed" style={{ color: "var(--fg-2)" }}>
            Create a bot via @BotFather, paste the token below, add your numeric Telegram ID (send{" "}
            <code className="font-mono">/myid</code> to your bot to check), and click Save &amp;
            register webhook on your HTTPS domain.
          </p>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Bot token (leave blank to keep current)
              </label>
              <input
                type="password"
                value={telegramBotToken}
                onChange={(e) => setTelegramBotToken(e.target.value)}
                placeholder="123456:ABC-DEF"
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Bot username
              </label>
              <input
                type="text"
                value={telegramBotUsername}
                onChange={(e) => setTelegramBotUsername(e.target.value)}
                placeholder="RISXSMSBot"
                className="w-full px-3.5 h-10 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
                Admin Telegram IDs (comma-separated)
              </label>
              <input
                type="text"
                value={telegramAdminIds}
                onChange={(e) => setTelegramAdminIds(e.target.value)}
                placeholder="123456789, 987654321"
                className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              disabled={savingTelegram}
              onClick={() => saveTelegramBot(false)}
              className="px-5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hover)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
            >
              <Save className="w-3.5 h-3.5" strokeWidth={1.5} /> Save bot settings
            </button>
            <button
              disabled={savingTelegram}
              onClick={() => saveTelegramBot(true)}
              className="risx-btn-primary px-5 h-9 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={1.5} /> Save &amp; register webhook
            </button>
          </div>
        </div>

        {/* Deposit Requests */}
        <div className="risx-panel p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
            <h2 className="text-base font-medium">Deposit requests</h2>
          </div>

          {data.deposits.length === 0 ? (
            <div className="text-sm py-4" style={{ color: "var(--muted)" }}>
              No deposit requests submitted yet
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.deposits.map((d) => (
                <div
                  key={d.id}
                  className="risx-card-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-sm num">
                      {d.user.name} ({d.user.email}) — ₹{d.amount.toFixed(2)} via {d.method}
                    </div>
                    <div className="font-mono" style={{ color: "var(--muted)" }}>
                      Ref <code>{d.referenceCode}</code> ·{" "}
                      {new Date(d.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {d.status === "PENDING" ? (
                      <>
                        <button
                          onClick={() => handleDeposit(d.id, "APPROVE")}
                          className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card)]"
                          style={{ borderColor: "var(--green)", color: "var(--green)" }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Approve
                        </button>
                        <button
                          onClick={() => handleDeposit(d.id, "REJECT")}
                          className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card)]"
                          style={{ borderColor: "var(--red)", color: "var(--red)" }}
                        >
                          <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="font-mono font-medium">{d.status}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Gift Codes & Users */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="risx-panel p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Gift className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <h2 className="text-base font-medium">Gift codes</h2>
            </div>

            <form onSubmit={createGiftCode} className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder="CODE50"
                value={newGiftCode}
                onChange={(e) => setNewGiftCode(e.target.value)}
                className="px-3 h-9 rounded-lg border text-xs font-mono uppercase"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <input
                type="number"
                required
                min={1}
                placeholder="Amount ₹"
                value={newGiftAmount}
                onChange={(e) => setNewGiftAmount(Number(e.target.value))}
                className="px-3 h-9 rounded-lg border text-xs font-mono num"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <button type="submit" className="risx-btn-primary h-9 rounded-lg text-xs font-medium cursor-pointer num">
                Create ({newGiftMaxUses} max)
              </button>
            </form>

            <div className="space-y-2">
              {data.giftCodes.map((g) => (
                <div
                  key={g.id}
                  className="risx-card-2 p-3 flex items-center justify-between text-xs font-mono num"
                >
                  <div>
                    <code className="font-medium">{g.code}</code> · ₹{g.amount.toFixed(2)} ·{" "}
                    <span style={{ color: "var(--muted)" }}>
                      {g.usedCount}/{g.maxUses} used
                    </span>
                  </div>
                  <button
                    onClick={() => toggleGiftCode(g.id)}
                    className="px-2.5 h-7 rounded border font-medium cursor-pointer hover:bg-[var(--card)]"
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

          <div className="risx-panel p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                <h2 className="text-base font-medium">Users &amp; manual credit</h2>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSearchingUsers(true);
                  try {
                    await load(false, userSearch);
                  } finally {
                    setSearchingUsers(false);
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="h-8 px-2.5 rounded border text-xs outline-none w-44 sm:w-56"
                  style={{
                    backgroundColor: "var(--card-2)",
                    borderColor: "var(--border)",
                    color: "var(--fg)",
                  }}
                />
                <button
                  type="submit"
                  disabled={searchingUsers}
                  className="h-8 px-3 rounded border text-xs font-medium cursor-pointer hover:bg-[var(--card-2)] disabled:opacity-60"
                  style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                >
                  {searchingUsers ? "..." : "Search"}
                </button>
                {userSearch && (
                  <button
                    type="button"
                    onClick={async () => {
                      setUserSearch("");
                      setSearchingUsers(true);
                      try {
                        await load(false, "");
                      } finally {
                        setSearchingUsers(false);
                      }
                    }}
                    className="h-8 px-2.5 rounded border text-xs cursor-pointer hover:bg-[var(--card-2)]"
                    style={{ borderColor: "var(--border)", color: "var(--muted)" }}
                  >
                    Clear
                  </button>
                )}
              </form>
            </div>

            {resetResult && (
              <div
                className="p-3.5 rounded-lg border text-xs space-y-2"
                style={{
                  backgroundColor: "var(--card-2)",
                  borderColor: "var(--primary)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {resetResult.mode === "temp_password"
                      ? `Temporary password for ${resetResult.userEmail}`
                      : `Reset link for ${resetResult.userEmail}${resetResult.sentViaTelegram ? " (sent via Telegram)" : ""}`}
                  </span>
                  <button
                    onClick={() => setResetResult(null)}
                    className="p-1 rounded hover:bg-[var(--card)] cursor-pointer"
                    style={{ color: "var(--muted)" }}
                    aria-label="Close reset result"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <code
                    className="flex-1 px-2.5 py-1.5 rounded border font-mono text-xs truncate select-all"
                    style={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      color: "var(--fg)",
                    }}
                  >
                    {resetResult.temporaryPassword || resetResult.resetUrl}
                  </code>
                  <button
                    onClick={() => {
                      const val = resetResult.temporaryPassword || resetResult.resetUrl || "";
                      navigator.clipboard?.writeText(val);
                      showToast("Copied to clipboard", "success");
                    }}
                    className="px-2.5 h-7 rounded border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card)]"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                  >
                    <Copy className="w-3 h-3" strokeWidth={1.5} /> Copy
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {data.users.map((u) => (
                <div
                  key={u.id}
                  className="risx-card-2 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-medium">
                      {u.name} <span className="font-mono" style={{ color: "var(--muted)" }}>({u.role})</span>
                    </div>
                    <div className="font-mono num" style={{ color: "var(--muted)" }}>
                      {u.email} · {u._count.orders} orders ·{" "}
                      <span style={{ color: "var(--green)" }}>₹{u.balance.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="number"
                      placeholder="+/- ₹"
                      value={creditInputs[u.id] || ""}
                      onChange={(e) =>
                        setCreditInputs((p) => ({ ...p, [u.id]: e.target.value }))
                      }
                      className="w-20 px-2 h-8 rounded-lg border text-xs font-mono num"
                      style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--fg)" }}
                    />
                    <button
                      onClick={() => handleCreditUser(u.id)}
                      className="px-2.5 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                    >
                      Apply
                    </button>
                    <button
                      onClick={() => handleResetUserPassword(u.id, "temp_password")}
                      disabled={resettingUserId !== null}
                      className="px-2.5 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)] disabled:opacity-50"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                      title="Generate and set a temporary password"
                    >
                      {resettingUserId === `${u.id}:temp_password` ? "..." : "Temp PW"}
                    </button>
                    <button
                      onClick={() => handleResetUserPassword(u.id, "link")}
                      disabled={resettingUserId !== null}
                      className="px-2.5 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)] disabled:opacity-50"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                      title="Generate a 30-min reset link (and send via Telegram if linked)"
                    >
                      {resettingUserId === `${u.id}:link` ? "..." : "Reset Link"}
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
