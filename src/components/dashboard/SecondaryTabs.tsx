"use client";

import { useEffect, useMemo, useState } from "react";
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
  X,
} from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { formatPhoneWithCountryCode } from "@/lib/phone";
import { useToast } from "@/components/ToastProvider";
import { useTheme } from "@/components/ThemeProvider";
import { CountryFlag } from "@/components/CountryFlag";
import { ServiceIcon } from "@/components/ServiceIcon";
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
  const [orderPage, setOrderPage] = useState(1);
  const PAGE_SIZE = 20;

  const filtered = useMemo(
    () =>
      orders
        .filter((o) => {
          if (statusFilter !== "all") {
            if (statusFilter === "active" && !["pending", "active", "waiting_next"].includes(o.status))
              return false;
            if (statusFilter === "cancelled" && !["cancelled", "failed"].includes(o.status))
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
        }),
    [orders, statusFilter, fromDate, toDate, search, sortBy]
  );

  const totalOrderPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safeOrderPage = Math.min(orderPage, totalOrderPages);
  const pagedOrders = useMemo(
    () => filtered.slice((safeOrderPage - 1) * PAGE_SIZE, safeOrderPage * PAGE_SIZE),
    [filtered, safeOrderPage]
  );

  function exportCsv() {
    const header = ["ID", "Service", "Country", "Number", "Status", "OTP", "Price", "CreatedAt"];
    const rows = filtered.map((o) => [
      o.id,
      o.serviceName,
      o.countryName,
      formatPhoneWithCountryCode(o.phoneNumber, o.countryCode, o.countryName) || "",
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
          <h2 className="text-lg font-medium">Order history</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Inspect every activation, OTP code, and refund
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            className="px-3.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-2)]"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.5} /> Export CSV
          </button>
          <button
            onClick={onRefresh}
            className="px-3.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-2)]"
            style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.5} /> Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total orders", val: stats.totalOrders },
          { label: "Completed", val: stats.completedCount },
          { label: "Cancelled / expired", val: stats.cancelledCount },
          { label: "Total spent", val: formatMoney(stats.totalSpent, user.currency) },
        ].map((s) => (
          <div key={s.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {s.label}
            </div>
            <div className="text-xl font-mono font-medium mt-1 num">{s.val}</div>
          </div>
        ))}
      </div>

      <div className="risx-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service, country, phone, OTP, or ID"
              className="w-full pl-9 pr-3 h-9 rounded-lg border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="px-3 h-9 rounded-lg border text-xs font-mono"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="px-3 h-9 rounded-lg border text-xs font-mono"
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
              className="px-2.5 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--border)" }}
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} /> Clear
            </button>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 h-9 rounded-lg border text-xs font-medium"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="price_desc">Price: high to low</option>
            <option value="price_asc">Price: low to high</option>
            <option value="service_asc">Service A–Z</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["all", "active", "completed", "cancelled", "expired"] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className="px-3 h-7 rounded-md border text-xs font-medium capitalize cursor-pointer transition-colors"
                style={{
                  backgroundColor: statusFilter === st ? "var(--primary)" : "var(--card-2)",
                  borderColor: statusFilter === st ? "var(--primary)" : "var(--border)",
                  color: statusFilter === st ? "#ffffff" : "var(--fg-2)",
                }}
              >
                {st}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
            {filtered.length} orders
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="risx-card p-10 text-center text-sm" style={{ color: "var(--muted)" }}>
            No orders match the current filters
          </div>
        ) : (
          <>
            {pagedOrders.map((o) => {
              const isOk = o.status === "completed";
              const isBad = ["cancelled", "expired", "failed"].includes(o.status);
              return (
                <div
                  key={o.id}
                  className="risx-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <ServiceIcon code={o.serviceCode} name={o.serviceName} size={28} />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm">{o.serviceName}</span>
                        <span
                          className="text-xs font-mono capitalize"
                          style={{
                            color: isOk ? "var(--green)" : isBad ? "var(--red)" : "var(--primary)",
                          }}
                        >
                          · {o.status}
                        </span>
                        <span className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
                          #{o.id}
                          {o.upstreamActivationId ? ` · act:${o.upstreamActivationId}` : ""}
                        </span>
                      </div>
                      <div className="text-xs font-mono num flex flex-wrap items-center gap-1.5" style={{ color: "var(--muted)" }}>
                        <CountryFlag countryCode={o.countryCode} countryName={o.countryName} size={16} />
                        <span>
                          {o.countryName} · {formatPhoneWithCountryCode(o.phoneNumber, o.countryCode, o.countryName) || "N/A"} ·{" "}
                          {new Date(o.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {o.otpCode ? (
                      <span
                        className="px-2.5 h-7 rounded border font-mono text-xs font-medium inline-flex items-center num"
                        style={{
                          backgroundColor: "var(--bg-deep)",
                          borderColor: "var(--green)",
                          color: "var(--green)",
                        }}
                      >
                        OTP {o.otpCode}
                      </span>
                    ) : o.refunded ? (
                      <span className="text-xs font-mono" style={{ color: "var(--red)" }}>
                        Cancelled &amp; refunded
                      </span>
                    ) : null}

                    <span className="font-mono font-medium text-sm num">
                      {formatMoney(o.sellPrice, user.currency)}
                    </span>

                    <button
                      onClick={() => onRepeatOrder(o.serviceCode, o.countryCode)}
                      className="px-3 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-2)]"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
                    >
                      Repeat order
                    </button>
                  </div>
                </div>
              );
            })}
            {totalOrderPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs font-mono num" style={{ color: "var(--muted)" }}>
                <span>
                  Page {safeOrderPage} of {totalOrderPages} ({filtered.length} orders)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safeOrderPage <= 1}
                    onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                    className="px-3 h-8 rounded-lg border font-sans font-medium cursor-pointer disabled:opacity-45 hover:bg-[var(--card-2)]"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg)" }}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safeOrderPage >= totalOrderPages}
                    onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                    className="px-3 h-8 rounded-lg border font-sans font-medium cursor-pointer disabled:opacity-45 hover:bg-[var(--card-2)]"
                    style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg)" }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ==================== 3. CHILD PANEL ==================== */
export function ChildPanelTab({ user }: { user: DashboardUser }) {
  const { showToast } = useToast();
  const origin = typeof window !== "undefined" ? window.location.origin : "https://risxsms.pro";

  return (
    <div className="risx-panel p-6 sm:p-8 max-w-3xl space-y-5">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-lg border flex items-center justify-center"
          style={{
            backgroundColor: "var(--card-2)",
            borderColor: "var(--border-2)",
            color: "var(--primary)",
          }}
        >
          <Layers className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <div>
          <h2 className="text-lg font-medium">Child panel &amp; reseller API</h2>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Connect sub-panels, Telegram bots, or custom storefronts to your RISX-SMS balance
          </p>
        </div>
      </div>

      <p className="text-sm leading-relaxed" style={{ color: "var(--fg-2)" }}>
        Every RISX-SMS account includes an SMS-Activate compatible endpoint at{" "}
        <code className="font-mono text-xs">/stubs/handler_api.php</code>. Connect any bot or
        reseller script using your personal API key.
      </p>

      <div className="risx-card-2 p-4 space-y-2">
        <div className="text-xs" style={{ color: "var(--muted)" }}>
          Endpoint URL
        </div>
        <div className="flex items-center justify-between gap-2">
          <code className="text-xs font-mono truncate" style={{ color: "var(--accent-text)" }}>
            {origin}/stubs/handler_api.php?api_key={user.apiKey}&amp;action=getBalance&amp;format=json
          </code>
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(`${origin}/stubs/handler_api.php`);
              showToast("Endpoint copied", "success");
            }}
            className="px-3 h-8 rounded-lg border text-xs font-medium shrink-0 cursor-pointer hover:bg-[var(--card-hover)]"
            style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
          >
            Copy
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/docs" className="risx-btn-primary px-5 h-9 rounded-lg text-xs font-medium inline-flex items-center">
          Read API docs
        </Link>
        <Link
          href="/contact"
          className="px-5 h-9 rounded-lg border text-xs font-medium inline-flex items-center hover:bg-[var(--card-2)]"
          style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
        >
          Request sub-panel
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
          { label: "Total orders", value: stats.totalOrders },
          { label: "Completed", value: stats.completedCount },
          { label: "Active", value: stats.activeCount },
          { label: "Cancelled / expired", value: stats.cancelledCount },
          { label: "Total spent", value: formatMoney(stats.totalSpent, user.currency) },
          { label: "Success rate", value: `${stats.successRate}%` },
          { label: "SMS received", value: stats.smsReceivedCount },
          { label: "Message success", value: `${stats.successRate}%` },
        ].map((c) => (
          <div key={c.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {c.label}
            </div>
            <div className="text-xl font-mono font-medium mt-1 num">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="risx-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-base">Service delivery breakdown</h3>
          <span className="text-xs font-mono" style={{ color: "var(--muted)" }}>
            Top {topServices.length} services
          </span>
        </div>
        {topServices.length === 0 ? (
          <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
            Delivery breakdown will appear as orders complete
          </div>
        ) : (
          <div className="space-y-3.5">
            {topServices.map((s) => {
              const pct = s.count > 0 ? Math.round((s.ok / s.count) * 100) : 0;
              return (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{s.name}</span>
                    <span className="font-mono num" style={{ color: "var(--muted)" }}>
                      {s.ok}/{s.count} SMS ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded overflow-hidden" style={{ backgroundColor: "var(--card-2)" }}>
                    <div
                      className="h-full rounded"
                      style={{ width: `${Math.max(4, pct)}%`, backgroundColor: "var(--primary)" }}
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
  const [txPage, setTxPage] = useState(1);
  const TX_PAGE_SIZE = 20;

  const totalTxPages = Math.max(1, Math.ceil(transactions.length / TX_PAGE_SIZE));
  const safeTxPage = Math.min(txPage, totalTxPages);
  const pagedTransactions = useMemo(
    () => transactions.slice((safeTxPage - 1) * TX_PAGE_SIZE, safeTxPage * TX_PAGE_SIZE),
    [transactions, safeTxPage]
  );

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
      showToast(`Gift bonus credited: ₹${data.amount.toFixed(2)}`, "success");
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
        <div className="flex items-center gap-2 font-medium text-sm">
          <Gift className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          Redeem gift code
        </div>
        <form onSubmit={claimGift} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={giftCode}
            onChange={(e) => setGiftCode(e.target.value)}
            placeholder="Enter gift code"
            className="flex-1 px-3.5 h-10 rounded-lg border text-sm font-mono uppercase outline-none"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <button
            type="submit"
            disabled={claiming}
            className="risx-btn-primary px-5 h-10 rounded-lg font-medium text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
            {claiming ? "Claiming" : "Claim"}
          </button>
        </form>
      </div>

      {deposits.length > 0 && (
        <div className="risx-card p-5 space-y-3">
          <h3 className="font-medium text-sm">Recent deposit requests</h3>
          <div className="space-y-2">
            {deposits.map((d) => (
              <div
                key={d.id}
                className="risx-card-2 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="font-mono">
                  <span className="font-medium">{d.method}</span> · Ref{" "}
                  <code>{d.referenceCode}</code> ·{" "}
                  <span style={{ color: "var(--muted)" }}>
                    {new Date(d.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono num">
                  <span className="font-medium">{formatMoney(d.amount, user.currency)}</span>
                  <span
                    style={{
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

      <div className="risx-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-medium text-base">Transaction ledger</h3>
          <div className="flex items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 h-9 rounded-lg border text-xs font-medium"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            >
              <option value="all">All transactions</option>
              <option value="DEPOSIT">Deposits</option>
              <option value="SPEND">Purchases</option>
              <option value="REFUND">Refunds</option>
              <option value="COMMISSION">Affiliate</option>
              <option value="BONUS">Bonuses</option>
              <option value="ADMIN_CREDIT">Admin credits</option>
            </select>
            <button
              onClick={onOpenDeposit}
              className="risx-btn-primary px-3.5 h-9 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.5} /> Add funds
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {transactions.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              No transactions recorded yet
            </div>
          ) : (
            <>
              {pagedTransactions.map((t) => {
                const isCredit = t.type !== "SPEND";
                return (
                  <div
                    key={t.id}
                    className="risx-card-2 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono text-xs"
                          style={{ color: isCredit ? "var(--green)" : "var(--red)" }}
                        >
                          [{t.type}]
                        </span>
                        <span className="text-sm font-medium">{t.description}</span>
                      </div>
                      <div className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
                        {new Date(t.createdAt).toLocaleString()} ·{" "}
                        {formatMoney(t.balanceBefore, user.currency)} →{" "}
                        {formatMoney(t.balanceAfter, user.currency)}
                      </div>
                    </div>
                    <div
                      className="font-mono font-medium text-sm num"
                      style={{ color: isCredit ? "var(--green)" : "var(--red)" }}
                    >
                      {isCredit ? "+" : "-"}
                      {formatMoney(t.amount, user.currency)}
                    </div>
                  </div>
                );
              })}
              {totalTxPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-xs font-mono num" style={{ color: "var(--muted)" }}>
                  <span>
                    Page {safeTxPage} of {totalTxPages} ({transactions.length} entries)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={safeTxPage <= 1}
                      onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                      className="px-3 h-8 rounded-lg border font-sans font-medium cursor-pointer disabled:opacity-45 hover:bg-[var(--card-2)]"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg)" }}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={safeTxPage >= totalTxPages}
                      onClick={() => setTxPage((p) => Math.min(totalTxPages, p + 1))}
                      className="px-3 h-8 rounded-lg border font-sans font-medium cursor-pointer disabled:opacity-45 hover:bg-[var(--card-2)]"
                      style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg)" }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== 6. SETTINGS ==================== */
export function SettingsTab({
  user,
  config,
  onUserUpdated,
  onLogout,
}: {
  user: DashboardUser;
  config?: PublicConfig | null;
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
    Array<{
      id: string;
      event: string;
      statusCode: number | null;
      success: boolean;
      createdAt: string;
      errorMessage: string | null;
    }>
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
    <div className="space-y-6 max-w-4xl">
      {/* Account Settings */}
      <div className="risx-panel p-6 space-y-4">
        <h2 className="font-medium text-base">Account settings</h2>
        <div className="space-y-2.5">
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm">Sound notifications</span>
            <input
              type="checkbox"
              checked={user.soundOnCode}
              onChange={(e) => togglePref("soundOnCode", e.target.checked)}
            />
          </label>
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm">Dark mode</span>
            <input
              type="checkbox"
              checked={theme === "dark"}
              onChange={(e) => setTheme(e.target.checked ? "dark" : "light")}
            />
          </label>
          <label className="risx-card-2 p-3.5 flex items-center justify-between cursor-pointer">
            <span className="text-sm">Email notifications</span>
            <input
              type="checkbox"
              checked={user.emailNotifications}
              onChange={(e) => togglePref("emailNotifications", e.target.checked)}
            />
          </label>

          <div className="risx-card-2 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Key className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                API access key
              </div>
              <Link href="/docs" className="text-xs font-medium hover:underline" style={{ color: "var(--primary)" }}>
                Read API docs
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <code
                className="flex-1 px-3 h-9 rounded-lg text-xs font-mono flex items-center truncate border"
                style={{
                  backgroundColor: "var(--code-bg)",
                  borderColor: "var(--border)",
                  color: "var(--accent-text)",
                }}
              >
                {showKey ? user.apiKey : `${user.apiKey.slice(0, 8)}••••••••••••${user.apiKey.slice(-6)}`}
              </code>
              <button
                onClick={() => setShowKey((v) => !v)}
                className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                aria-label="Toggle API key visibility"
              >
                {showKey ? (
                  <EyeOff className="w-4 h-4" strokeWidth={1.5} />
                ) : (
                  <Eye className="w-4 h-4" strokeWidth={1.5} />
                )}
              </button>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(user.apiKey);
                  showToast("API key copied", "success");
                }}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
              >
                Copy
              </button>
              <button
                onClick={regenApiKey}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
              >
                Regenerate
              </button>
            </div>
          </div>

          <div className="risx-card-2 p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Send className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
                Telegram bot
              </div>
              <span
                className="text-xs font-medium px-2 py-0.5 rounded-full border"
                style={{
                  borderColor: user.telegramConnected ? "var(--green)" : "var(--border-2)",
                  color: user.telegramConnected ? "var(--green)" : "var(--muted)",
                }}
              >
                {user.telegramConnected
                  ? `Connected${user.telegramUsername ? ` (${user.telegramUsername})` : ""}`
                  : "Not connected"}
              </span>
            </div>
            <p className="text-xs" style={{ color: "var(--fg-2)" }}>
              {user.telegramConnected
                ? "Your Telegram account is linked for instant OTP notifications, deposits, and bot orders."
                : "Link your Telegram account to buy numbers, check balance, and get instant OTP alerts inside Telegram."}
            </p>
            {!user.telegramConnected && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {config?.telegramBotUsername ? (
                  <a
                    href={`https://t.me/${config.telegramBotUsername.replace(/^@/, "")}?start=link_${encodeURIComponent(user.apiKey)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="risx-btn-primary px-3.5 h-8 rounded-lg text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Connect @{config.telegramBotUsername.replace(/^@/, "")}
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(`/link ${user.apiKey}`);
                    showToast("Bot link command copied", "success");
                  }}
                  className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hover)]"
                  style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                >
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Copy /link command
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Webhook */}
      <div className="risx-panel p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Webhook className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
            <h2 className="font-medium text-base">Webhook</h2>
            <span
              className="text-xs font-mono"
              style={{ color: webhookEnabled ? "var(--green)" : "var(--muted)" }}
            >
              · {webhookEnabled ? "Active" : "Off"}
            </span>
          </div>
          <Link href="/docs#webhook" className="text-xs font-medium hover:underline" style={{ color: "var(--primary)" }}>
            Read the docs
          </Link>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Webhook URL (public HTTPS endpoint, expects 2xx within 8s)
            </label>
            <input
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://your-server.com/sms-webhook"
              className="w-full px-3.5 h-10 rounded-lg border text-sm font-mono outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={webhookEnabled}
              onChange={(e) => setWebhookEnabled(e.target.checked)}
            />
            Enable webhook push notifications
          </label>

          <div className="space-y-1.5">
            <label className="text-xs font-medium" style={{ color: "var(--fg-2)" }}>
              Signing secret (HMAC-SHA256 hex in X-Signature header)
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type={showSecret ? "text" : "password"}
                readOnly
                value={webhookSecret || "Created when you save your URL"}
                className="flex-1 px-3.5 h-9 rounded-lg border text-xs font-mono"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
              >
                {showSecret ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={regenSecret}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
              >
                New secret
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={saveWebhook}
              className="risx-btn-primary px-4 h-9 rounded-lg text-xs font-medium cursor-pointer"
            >
              Save webhook
            </button>
            <button
              type="button"
              onClick={sendTestWebhook}
              className="px-4 h-9 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card-hover)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
            >
              <Send className="w-3.5 h-3.5" strokeWidth={1.5} /> Send test event
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeliveries((v) => !v);
                loadDeliveries();
              }}
              className="px-4 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-hover)]"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card-2)" }}
            >
              Recent deliveries
            </button>
          </div>

          {showDeliveries && (
            <div className="space-y-2 pt-2">
              {deliveries.length === 0 ? (
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  No webhook deliveries recorded yet
                </div>
              ) : (
                deliveries.map((d) => (
                  <div
                    key={d.id}
                    className="risx-card-2 p-2.5 flex items-center justify-between text-xs font-mono"
                  >
                    <span>
                      {d.event} · {new Date(d.createdAt).toLocaleString()}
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
      <div className="risx-panel p-6 space-y-4">
        <div className="flex items-center gap-2 font-medium text-base">
          <Lock className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          Security &amp; session
        </div>
        <form onSubmit={changePassword} className="grid sm:grid-cols-3 gap-3">
          <input
            type="password"
            required
            placeholder="Current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="px-3.5 h-10 rounded-lg border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-3.5 h-10 rounded-lg border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <input
            type="password"
            required
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="px-3.5 h-10 rounded-lg border text-sm"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <div className="sm:col-span-3 flex flex-wrap justify-between gap-2 pt-1">
            <button
              type="submit"
              className="risx-btn-primary px-5 h-9 rounded-lg text-xs font-medium cursor-pointer"
            >
              Update password
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-5 h-9 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--red)", color: "var(--red)" }}
            >
              Sign out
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
      <div className="risx-banner rounded-2xl p-6 sm:p-8 space-y-2">
        <div className="text-xs font-mono" style={{ color: "var(--primary)" }}>
          Referral program
        </div>
        <h2 className="text-2xl font-medium tracking-[-0.02em]">
          Earn {config.affiliatePercent}% on every referral deposit
        </h2>
        <p className="text-sm" style={{ color: "var(--fg-2)" }}>
          Every approved deposit made by users you invite credits {config.affiliatePercent}% directly
          to your wallet balance.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Total earned", val: formatMoney(data?.metrics.totalEarned ?? 0, user.currency) },
          { label: "Today's earnings", val: formatMoney(data?.metrics.todayEarned ?? 0, user.currency) },
          { label: "Total referrals", val: data?.metrics.totalReferrals ?? 0 },
          { label: "Active referrals", val: data?.metrics.activeReferrals ?? 0 },
          { label: "Commission rate", val: `${data?.metrics.ratePercent ?? config.affiliatePercent}%` },
        ].map((m) => (
          <div key={m.label} className="risx-card p-4">
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {m.label}
            </div>
            <div className="text-lg font-mono font-medium mt-1 num">{m.val}</div>
          </div>
        ))}
      </div>

      <div className="risx-card p-5 space-y-3">
        <div className="flex items-center gap-2 font-medium text-sm">
          <Share2 className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          Your referral link
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            readOnly
            value={refUrl}
            className="flex-1 px-3.5 h-10 rounded-lg border text-xs font-mono"
            style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
          />
          <button
            onClick={async () => {
              await navigator.clipboard.writeText(refUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
              showToast("Referral link copied", "success");
            }}
            className="risx-btn-primary px-5 h-10 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            Copy link
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="risx-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-sm">Commission history</h3>
            <button onClick={load} className="text-xs font-medium cursor-pointer hover:underline" style={{ color: "var(--primary)" }}>
              Refresh
            </button>
          </div>
          {!data || data.commissions.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: "var(--muted)" }}>
              No commissions earned yet
            </div>
          ) : (
            <div className="space-y-2">
              {data.commissions.map((c) => (
                <div key={c.id} className="risx-card-2 p-3 flex justify-between text-xs font-mono num">
                  <div>
                    <strong className="font-sans font-medium">{c.referee}</strong> · {c.serviceCode} (
                    {formatMoney(c.orderAmount, user.currency)} @ {c.ratePercent}%)
                  </div>
                  <div className="font-medium" style={{ color: "var(--green)" }}>
                    +{formatMoney(c.commissionAmount, user.currency)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="risx-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-sm">Referral history</h3>
            <button onClick={load} className="text-xs font-medium cursor-pointer hover:underline" style={{ color: "var(--primary)" }}>
              Refresh
            </button>
          </div>
          {!data || data.referrals.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: "var(--muted)" }}>
              No referrals yet
            </div>
          ) : (
            <div className="space-y-2">
              {data.referrals.map((r) => (
                <div key={r.id} className="risx-card-2 p-3 flex justify-between text-xs font-mono num">
                  <div>
                    <strong className="font-sans font-medium">{r.referee}</strong> · Joined{" "}
                    {new Date(r.joinedAt).toLocaleDateString()}
                  </div>
                  <div className="font-medium">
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
