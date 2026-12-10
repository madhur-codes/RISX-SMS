"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  RefreshCw,
  Search,
  Copy,
  Key,
  Webhook,
  Lock,
  Gift,
  Plus,
  Share2,
  Eye,
  EyeOff,
  Check,
  Send,
  Layers,
} from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";
import type {
  DashboardUser,
  DepositRequestRecord,
  OrderRecord,
  OrderStats,
  PublicConfig,
  TransactionRecord,
} from "./types";

/* ==================== 2. ORDER HISTORY ==================== */
export function OrderHistoryTab({
  user,
  orders,
  stats,
  onRefresh,
  onRepeatOrder,
}: {
  user: DashboardUser;
  orders: OrderRecord[];
  stats: OrderStats;
  onRefresh: () => void;
  onRepeatOrder: (serviceCode: string, countryCode: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const filtered = orders
    .filter((o) => {
      if (statusFilter !== "all") {
        if (statusFilter === "active" && !["pending", "active", "waiting_next"].includes(o.status))
          return false;
        if (
          statusFilter === "cancelled" &&
          !["cancelled", "failed"].includes(o.status)
        )
          return false;
        if (["completed", "expired"].includes(statusFilter) && o.status !== statusFilter)
          return false;
      }
      if (fromDate && new Date(o.createdAt) < new Date(`${fromDate}T00:00:00`)) return false;
      if (toDate && new Date(o.createdAt) > new Date(`${toDate}T23:59:59`)) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.serviceName.toLowerCase().includes(q) ||
          o.countryName.toLowerCase().includes(q) ||
          (o.phoneNumber || "").toLowerCase().includes(q) ||
          (o.otpCode || "").toLowerCase().includes(q) ||
          String(o.id).includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "oldest") return +new Date(a.createdAt) - +new Date(b.createdAt);
      if (sortBy === "price_desc") return b.sellPrice - a.sellPrice;
      if (sortBy === "price_asc") return a.sellPrice - b.sellPrice;
      if (sortBy === "service_asc") return a.serviceName.localeCompare(b.serviceName);
      return +new Date(b.createdAt) - +new Date(a.createdAt);
    });

  function exportCsv() {
    const header = ["ID", "Service", "Country", "Number", "Status", "OTP", "Price", "CreatedAt"];
    const rows = filtered.map((o) => [
      o.id,
      o.serviceName,
      o.countryName,
      o.phoneNumber || "",
      o.status,
      o.otpCode || "",
      o.sellPrice.toFixed(2),
      o.createdAt,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `risxsms-orders-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">Order History</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Track every activation, OTP code, and refund
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            className="px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Orders", val: stats.totalOrders },
          { label: "Completed", val: stats.completedCount },
          { label: "Cancelled / Expired", val: stats.cancelledCount },
          { label: "Total Spent", val: formatMoney(stats.totalSpent, user.currency) },
        ].map((s) => (
          <div key={s.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {s.label}
            </div>
            <div className="text-xl font-black mt-1">{s.val}</div>
          </div>
        ))}
      </div>

      <div className="risx-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service, country, phone, OTP, #ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 py-2 rounded-xl border text-xs"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 py-2 rounded-xl border text-xs"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          {(fromDate || toDate || search || statusFilter !== "all") && (
            <button
              onClick={() => {
                setFromDate("");
                setToDate("");
                setSearch("");
                setStatusFilter("all");
              }}
              className="px-2.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{ borderColor: "var(--border)" }}
            >
              ✕ Clear
            </button>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl border text-xs font-semibold"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="price_desc">Price: High→Low</option>
            <option value="price_asc">Price: Low→High</option>
            <option value="service_asc">Service A–Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "active", "completed", "cancelled", "expired"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className="px-3 py-1 rounded-full border text-xs font-bold capitalize cursor-pointer"
                style={{
                  backgroundColor: statusFilter === st ? "var(--primary)" : "var(--card-2)",
                  borderColor: statusFilter === st ? "var(--primary)" : "var(--border)",
                  color: statusFilter === st ? "#fff" : "var(--fg)",
                }}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
            {filtered.length} orders
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="risx-card p-10 text-center text-sm" style={{ color: "var(--muted)" }}>
            No orders match the current filters.
          </div>
        ) : (
          filtered.map((o) => {
            const isOk = o.status === "completed";
            const isBad = ["cancelled", "expired", "failed"].includes(o.status);
            return (
              <div
                key={o.id}
                className="risx-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">{o.serviceName}</span>
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-bold capitalize"
                      style={{
                        backgroundColor: isOk
                          ? "color-mix(in srgb, var(--green) 16%, transparent)"
                          : isBad
                          ? "color-mix(in srgb, var(--red) 16%, transparent)"
                          : "color-mix(in srgb, var(--secondary) 16%, transparent)",
                        color: isOk
                          ? "var(--green)"
                          : isBad
                          ? "var(--red)"
                          : "var(--secondary)",
                      }}
                    >
                      {o.status}
                    </span>
                    <span className="text-xs font-mono" style={{ color: "var(--muted)" }}>
                      ORDER#{o.id}
                      {o.upstreamActivationId ? ` · ACT${o.upstreamActivationId}` : ""}
                    </span>
                  </div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {o.countryName} · {o.phoneNumber || "N/A"} ·{" "}
                    {new Date(o.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {o.otpCode ? (
                    <span
                      className="px-3 py-1 rounded-lg font-mono text-xs font-black"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--green) 15%, transparent)",
                        color: "var(--green)",
                      }}
                    >
                      OTP: {o.otpCode}
                    </span>
                  ) : o.refunded ? (
                    <span className="text-xs font-semibold" style={{ color: "var(--red)" }}>
                      ✕ Cancelled & Refunded
                    </span>
                  ) : null}

                  <span className="font-extrabold text-sm">
                    {formatMoney(o.sellPrice, user.currency)}
                  </span>

                  <button
                    onClick={() => onRepeatOrder(o.serviceCode, o.countryCode)}
                    className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:opacity-80"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
                  >
                    Repeat Order
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ==================== 3. CHILD PANEL ==================== */
export function ChildPanelTab({ user }: { user: DashboardUser }) {
  const { showToast } = useToast();
  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";

  return (
    <div className="risx-card p-6 sm:p-8 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
          style={{ background: "var(--gradient-btn)" }}
        >
          <Layers className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold">Child Panel & Reseller API</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Connect sub-panels, Telegram bots, or custom storefronts directly to your RISX-SMS balance
          </p>
        </div>
      </div>

      <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
        Every RISX-SMS account includes an SMS-Activate / SastaSMS-compatible endpoint at{" "}
        <code>/stubs/handler_api.php</code>. Any bot or reseller script can connect right away using
        your personal API key.
      </p>

      <div className="risx-card-2 p-4 space-y-2">
        <div className="text-xs font-bold uppercase" style={{ color: "var(--muted)" }}>
          Your Endpoint URL
        </div>
        <div className="flex items-center justify-between gap-2">
          <code className="text-xs sm:text-sm font-mono truncate" style={{ color: "var(--accent-text)" }}>
            {origin}/stubs/handler_api.php?api_key={user.apiKey}&action=getBalance&format=json
          </code>
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(`${origin}/stubs/handler_api.php`);
              showToast("Endpoint copied", "success");
            }}
            className="px-2.5 py-1 rounded-lg border text-xs font-semibold shrink-0 cursor-pointer"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            Copy
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/docs" className="risx-btn-primary px-5 py-2.5 rounded-xl text-sm font-bold">
          Read Full API Docs
        </Link>
        <Link
          href="/contact"
          className="px-5 py-2.5 rounded-xl border text-sm font-semibold"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
        >
          Request Dedicated Sub-Panel
        </Link>
      </div>
    </div>
  );
}

/* ==================== 4. QUERY STATISTICS ==================== */
export function QueryStatisticsTab({
  user,
  orders,
  stats,
}: {
  user: DashboardUser;
  orders: OrderRecord[];
  stats: OrderStats;
}) {
  const byService = new Map<string, { name: string; count: number; ok: number }>();
  for (const o of orders) {
    const cur = byService.get(o.serviceCode) || { name: o.serviceName, count: 0, ok: 0 };
    cur.count += 1;
    if (o.otpCode) cur.ok += 1;
    byService.set(o.serviceCode, cur);
  }
  const topServices = [...byService.values()].sort((a, b) => b.count - a.count).slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Orders", value: stats.totalOrders },
          { label: "Completed", value: stats.completedCount },
          { label: "Active", value: stats.activeCount },
          { label: "Cancelled / Expired", value: stats.cancelledCount },
          { label: "Total Spent", value: formatMoney(stats.totalSpent, user.currency) },
          { label: "Success Rate", value: `${stats.successRate}%` },
          { label: "SMS Received", value: stats.smsReceivedCount },
          { label: "Message Success", value: `${stats.successRate}%` },
        ].map((c) => (
          <div key={c.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {c.label}
            </div>
            <div className="text-xl font-black mt-1">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="risx-card p-6 space-y-4">
        <h3 className="font-extrabold text-base">Service Performance Breakdown</h3>
        {topServices.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
            Charts will appear here as order data accumulates.
          </div>
        ) : (
          <div className="space-y-3">
            {topServices.map((s) => {
              const pct = s.count > 0 ? Math.round((s.ok / s.count) * 100) : 0;
              return (
                <div key={s.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{s.name}</span>
                    <span style={{ color: "var(--muted)" }}>
                      {s.ok}/{s.count} SMS ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--card-2)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(4, pct)}%`, background: "var(--gradient-btn)" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ==================== 5. BALANCE HISTORY ==================== */
export function BalanceHistoryTab({
  user,
  onOpenDeposit,
  onBalanceChanged,
}: {
  user: DashboardUser;
  onOpenDeposit: () => void;
  onBalanceChanged: () => void;
}) {
  const { showToast } = useToast();
  const [giftCode, setGiftCode] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [deposits, setDeposits] = useState<DepositRequestRecord[]>([]);

  const loadHistory = async (filter = typeFilter) => {
    const res = await fetch(`/api/wallet/transactions?type=${encodeURIComponent(filter)}`);
    if (res.ok) {
      const data = await res.json();
      setTransactions(data.transactions || []);
      setDeposits(data.depositRequests || []);
    }
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/wallet/transactions?type=${encodeURIComponent(typeFilter)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setTransactions(data.transactions || []);
        setDeposits(data.depositRequests || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [typeFilter]);

  async function claimGift(e: React.FormEvent) {
    e.preventDefault();
    if (!giftCode.trim()) return;
    setClaiming(true);
    try {
      const res = await fetch("/api/wallet/gift-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: giftCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Invalid gift code", "error");
        return;
      }
      showToast(`Claimed ₹${data.amount.toFixed(2)} gift bonus!`, "success");
      setGiftCode("");
      loadHistory(typeFilter);
      onBalanceChanged();
    } catch {
      showToast("Failed to claim gift code", "error");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="risx-card p-5 space-y-3">
        <div className="flex items-center gap-2 font-extrabold text-base">
          <Gift className="w-5 h-5" style={{ color: "var(--primary)" }} />
          Redeem Gift Code
        </div>
        <form onSubmit={claimGift} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={giftCode}
            onChange={(e) => setGiftCode(e.target.value)}
            placeholder="Enter gift code e.g. WELCOME50"
            className="flex-1 px-3.5 py-2.5 rounded-xl border text-sm uppercase outline-none"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <button
            type="submit"
            disabled={claiming}
            className="risx-btn-primary px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer"
          >
            {claiming ? "Claiming..." : "✓ Claim"}
          </button>
        </form>
      </div>

      {deposits.length > 0 && (
        <div className="risx-card p-5 space-y-3">
          <h3 className="font-extrabold text-sm">Recent Deposit Requests</h3>
          <div className="space-y-2">
            {deposits.map((d) => (
              <div
                key={d.id}
                className="risx-card-2 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-bold">{d.method}</span> · Ref:{" "}
                  <code className="font-mono">{d.referenceCode}</code> ·{" "}
                  <span style={{ color: "var(--muted)" }}>
                    {new Date(d.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{formatMoney(d.amount, user.currency)}</span>
                  <span
                    className="px-2 py-0.5 rounded-full font-bold"
                    style={{
                      backgroundColor:
                        d.status === "APPROVED"
                          ? "color-mix(in srgb, var(--green) 16%, transparent)"
                          : d.status === "REJECTED"
                          ? "color-mix(in srgb, var(--red) 16%, transparent)"
                          : "color-mix(in srgb, var(--yellow) 16%, transparent)",
                      color:
                        d.status === "APPROVED"
                          ? "var(--green)"
                          : d.status === "REJECTED"
                          ? "var(--red)"
                          : "var(--yellow)",
                    }}
                  >
                    {d.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="risx-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-extrabold text-base">Transaction Ledger</h3>
          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border text-xs font-semibold"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            >
              <option value="all">All Transactions</option>
              <option value="DEPOSIT">Deposits</option>
              <option value="SPEND">Purchases</option>
              <option value="REFUND">Refunds</option>
              <option value="COMMISSION">Affiliate</option>
              <option value="BONUS">Bonuses</option>
              <option value="ADMIN_CREDIT">Admin Credits</option>
            </select>
            <button
              onClick={onOpenDeposit}
              className="risx-btn-primary px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Funds
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {transactions.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              No transactions yet.
            </div>
          ) : (
            transactions.map((t) => {
              const isCredit = t.type !== "SPEND";
              return (
                <div
                  key={t.id}
                  className="risx-card-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-bold"
                        style={{
                          backgroundColor: isCredit
                            ? "color-mix(in srgb, var(--green) 16%, transparent)"
                            : "color-mix(in srgb, var(--red) 16%, transparent)",
                          color: isCredit ? "var(--green)" : "var(--red)",
                        }}
                      >
                        {t.type}
                      </span>
                      <span className="text-sm font-semibold">{t.description}</span>
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {new Date(t.createdAt).toLocaleString()} ·{" "}
                      {formatMoney(t.balanceBefore, user.currency)} →{" "}
                      {formatMoney(t.balanceAfter, user.currency)}
                    </div>
                  </div>
                  <div
                    className="font-extrabold text-sm"
                    style={{ color: isCredit ? "var(--green)" : "var(--red)" }}
                  >
                    {isCredit ? "+" : "-"}
                    {formatMoney(t.amount, user.currency)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. SETTINGS ==================== */
export function SettingsTab({
  user,
  onUserUpdated,
  onLogout,
}: {
  user: DashboardUser;
  onUserUpdated: () => void;
  onLogout: () => void;
}) {
  const { showToast } = useToast();
  const { theme, setTheme } = useTheme();
  const [showKey, setShowKey] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState(user.webhookUrl || "");
  const [webhookEnabled, setWebhookEnabled] = useState(user.webhookEnabled);
  const [webhookSecret, setWebhookSecret] = useState(user.webhookSecret || "");
  const [showSecret, setShowSecret] = useState(false);
  const [deliveries, setDeliveries] = useState<
    Array<{ id: string; event: string; statusCode: number | null; success: boolean; createdAt: string; errorMessage: string | null }>
  >([]);
  const [showDeliveries, setShowDeliveries] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function togglePref(field: "soundOnCode" | "emailNotifications", val: boolean) {
    await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: val }),
    });
    onUserUpdated();
  }

  async function regenApiKey() {
    const res = await fetch("/api/settings/api-key", { method: "POST" });
    if (res.ok) {
      showToast("New API key generated", "success");
      onUserUpdated();
    }
  }

  async function saveWebhook() {
    const res = await fetch("/api/settings/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save", webhookUrl, webhookEnabled }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to save webhook", "error");
      return;
    }
    setWebhookSecret(data.webhookSecret || "");
    showToast("Webhook settings saved", "success");
    onUserUpdated();
  }

  async function regenSecret() {
    const res = await fetch("/api/settings/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "regenerate_secret" }),
    });
    const data = await res.json();
    if (res.ok) {
      setWebhookSecret(data.webhookSecret);
      showToast("Webhook secret rotated", "success");
    }
  }

  async function sendTestWebhook() {
    const res = await fetch("/api/settings/webhook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test" }),
    });
    const data = await res.json();
    if (data.success) {
      showToast(`Test webhook delivered (HTTP ${data.statusCode})`, "success");
    } else {
      showToast(data.errorMessage || data.reason || "Test webhook failed", "error");
    }
    loadDeliveries();
  }

  async function loadDeliveries() {
    const res = await fetch("/api/settings/webhook");
    if (res.ok) {
      const data = await res.json();
      setDeliveries(data.deliveries || []);
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New passwords do not match", "error");
      return;
    }
    const res = await fetch("/api/settings/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to update password", "error");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    showToast("Password updated", "success");
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Account Settings */}
      <div className="risx-card p-6 space-y-4">
        <h2 className="font-extrabold text-base">Account Settings</h2>
        <div className="space-y-3">
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium">Sound Notifications</span>
            <input
              type="checkbox"
              checked={user.soundOnCode}
              onChange={(e) => togglePref("soundOnCode", e.target.checked)}
              className="w-4 h-4 accent-purple-500"
            />
          </label>
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium">Dark Mode</span>
            <input
              type="checkbox"
              checked={theme === "dark"}
              onChange={(e) => setTheme(e.target.checked ? "dark" : "light")}
              className="w-4 h-4 accent-purple-500"
            />
          </label>
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm font-medium">Email Notifications</span>
            <input
              type="checkbox"
              checked={user.emailNotifications}
              onChange={(e) => togglePref("emailNotifications", e.target.checked)}
              className="w-4 h-4 accent-purple-500"
            />
          </label>

          <div className="risx-card-2 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Key className="w-4 h-4" style={{ color: "var(--primary)" }} />
                API Access Key
              </div>
              <Link href="/docs" className="text-xs font-semibold hover:underline" style={{ color: "var(--primary)" }}>
                Read API Docs →
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code
                className="flex-1 px-3 py-2 rounded-lg text-xs font-mono truncate"
                style={{ backgroundColor: "var(--code-bg)", color: "var(--accent-text)" }}
              >
                {showKey ? user.apiKey : `${user.apiKey.slice(0, 8)}••••••••••••${user.apiKey.slice(-6)}`}
              </code>
              <button
                onClick={() => setShowKey((v) => !v)}
                className="px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(user.apiKey);
                  showToast("API key copied", "success");
                }}
                className="px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                Copy
              </button>
              <button
                onClick={regenApiKey}
                className="px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                Regenerate
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Webhook */}
      <div className="risx-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Webhook className="w-5 h-5" style={{ color: "var(--secondary)" }} />
            <h2 className="font-extrabold text-base">Webhook</h2>
            <span
              className="px-2 py-0.5 rounded-full text-[11px] font-bold"
              style={{
                backgroundColor: webhookEnabled
                  ? "color-mix(in srgb, var(--green) 16%, transparent)"
                  : "var(--card-2)",
                color: webhookEnabled ? "var(--green)" : "var(--muted)",
              }}
            >
              {webhookEnabled ? "On" : "Off"}
            </span>
          </div>
          <Link href="/docs#webhook" className="text-xs font-semibold hover:underline" style={{ color: "var(--primary)" }}>
            Read the docs →
          </Link>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
              Webhook URL (https:// public endpoint, expects 2xx within 8s)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-server.com/sms-webhook"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={webhookEnabled}
              onChange={(e) => setWebhookEnabled(e.target.checked)}
              className="w-4 h-4 accent-purple-500"
            />
            Enable webhook push notifications
          </label>

          <div className="space-y-1">
            <label className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
              Signing secret (HMAC-SHA256 hex in X-Signature header)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type={showSecret ? "text" : "password"}
                readOnly
                value={webhookSecret || "Created when you save your URL"}
                className="flex-1 px-3.5 py-2 rounded-xl border text-xs font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
              >
                {showSecret ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={regenSecret}
                className="px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
              >
                New secret
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={saveWebhook}
              className="risx-btn-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Save webhook
            </button>
            <button
              type="button"
              onClick={sendTestWebhook}
              className="px-4 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              <Send className="w-3.5 h-3.5" /> Send test event
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeliveries((v) => !v);
                loadDeliveries();
              }}
              className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              Recent deliveries
            </button>
          </div>

          {showDeliveries && (
            <div className="space-y-2 pt-2">
              {deliveries.length === 0 ? (
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  No webhook deliveries recorded yet.
                </div>
              ) : (
                deliveries.map((d) => (
                  <div
                    key={d.id}
                    className="risx-card-2 p-2.5 flex items-center justify-between text-xs"
                  >
                    <span>
                      <strong>{d.event}</strong> · {new Date(d.createdAt).toLocaleString()}
                    </span>
                    <span style={{ color: d.success ? "var(--green)" : "var(--red)" }}>
                      {d.success ? `HTTP ${d.statusCode}` : d.errorMessage || "Failed"}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Password & Sign Out */}
      <div className="risx-card p-6 space-y-4">
        <div className="flex items-center gap-2 font-extrabold text-base">
          <Lock className="w-4 h-4" style={{ color: "var(--red)" }} />
          Security & Session
        </div>
        <form onSubmit={changePassword} className="grid sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="px-3.5 py-2 rounded-xl border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New Password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-3.5 py-2 rounded-xl border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="password"
            required
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="px-3.5 py-2 rounded-xl border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <div className="sm:col-span-3 flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="submit"
              className="risx-btn-primary px-5 py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              Update Password
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              style={{ borderColor: "var(--red)", color: "var(--red)" }}
            >
              Logout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ==================== 7. AFFILIATE ==================== */
export function AffiliateTab({
  user,
  config,
}: {
  user: DashboardUser;
  config: PublicConfig;
}) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [data, setData] = useState<{
    metrics: {
      totalEarned: number;
      todayEarned: number;
      totalReferrals: number;
      activeReferrals: number;
      ratePercent: number;
    };
    commissions: Array<{
      id: string;
      referee: string;
      serviceCode: string;
      orderAmount: number;
      ratePercent: number;
      commissionAmount: number;
      createdAt: string;
    }>;
    referrals: Array<{
      id: string;
      referee: string;
      joinedAt: string;
      active: boolean;
      totalCommission: number;
    }>;
  } | null>(null);

  const load = async () => {
    const res = await fetch("/api/affiliate");
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    let active = true;
    fetch("/api/affiliate")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const origin = typeof window !== "undefined" ? window.location.origin : "https://risxsms.pro";
  const refUrl = `${origin}/register?ref=${user.referralCode}`;

  return (
    <div className="space-y-6">
      <div className="risx-banner rounded-2xl p-6 sm:p-8 text-white space-y-2">
        <h2 className="text-2xl font-black">Earn with Every Referral Deposit</h2>
        <p className="text-sm text-white/85">
          Get {config.affiliatePercent}% lifetime commission on every approved deposit made by
          users you invite. Instant wallet credits!
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Total Earned", val: formatMoney(data?.metrics.totalEarned ?? 0, user.currency) },
          { label: "Today's Earnings", val: formatMoney(data?.metrics.todayEarned ?? 0, user.currency) },
          { label: "Total Referrals", val: data?.metrics.totalReferrals ?? 0 },
          { label: "Active Referrals", val: data?.metrics.activeReferrals ?? 0 },
          { label: "Commission Rate", val: `${data?.metrics.ratePercent ?? config.affiliatePercent}%` },
        ].map((m) => (
          <div key={m.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {m.label}
            </div>
            <div className="text-lg font-black mt-1">{m.val}</div>
          </div>
        ))}
      </div>

      <div className="risx-card p-5 space-y-3">
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <Share2 className="w-4 h-4" style={{ color: "var(--primary)" }} />
          Your Referral Link
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            readOnly
            value={refUrl}
            className="flex-1 px-3.5 py-2.5 rounded-xl border text-xs font-mono"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(refUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
              showToast("Referral link copied", "success");
            }}
            className="risx-btn-primary px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Link
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="risx-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm">Commission History</h3>
            <button onClick={load} className="text-xs font-semibold cursor-pointer" style={{ color: "var(--primary)" }}>
              Refresh
            </button>
          </div>
          {!data || data.commissions.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: "var(--muted)" }}>
              No commissions earned yet.
            </div>
          ) : (
            <div className="space-y-2">
              {data.commissions.map((c) => (
                <div key={c.id} className="risx-card-2 p-3 flex justify-between text-xs">
                  <div>
                    <strong>{c.referee}</strong> · {c.serviceCode} (
                    {formatMoney(c.orderAmount, user.currency)} @ {c.ratePercent}%)
                  </div>
                  <div className="font-bold" style={{ color: "var(--green)" }}>
                    +{formatMoney(c.commissionAmount, user.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="risx-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-sm">Referral History</h3>
            <button onClick={load} className="text-xs font-semibold cursor-pointer" style={{ color: "var(--primary)" }}>
              Refresh
            </button>
          </div>
          {!data || data.referrals.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: "var(--muted)" }}>
              No referrals yet. Share your link above to start earning!
            </div>
          ) : (
            <div className="space-y-2">
              {data.referrals.map((r) => (
                <div key={r.id} className="risx-card-2 p-3 flex justify-between text-xs">
                  <div>
                    <strong>{r.referee}</strong> · Joined {new Date(r.joinedAt).toLocaleDateString()}
                  </div>
                  <div className="font-bold">
                    {formatMoney(r.totalCommission, user.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
