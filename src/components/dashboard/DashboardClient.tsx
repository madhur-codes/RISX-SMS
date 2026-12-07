"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Sun,
  Moon,
  Wallet,
  Volume2,
  ChevronDown,
  Shield,
  MessageCircle,
  LogOut,
  Settings as SettingsIcon,
  Gift,
  ShoppingBag,
  History,
  Layers,
  BarChart3,
  Receipt,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";
import { CURRENCY_META, formatMoney } from "@/lib/currency";
import { DepositModal, SoundModal } from "./DepositAndSoundModals";
import { ServiceSelectionTab } from "./ServiceSelectionTab";
import {
  AffiliateTab,
  BalanceHistoryTab,
  ChildPanelTab,
  OrderHistoryTab,
  QueryStatisticsTab,
  SettingsTab,
} from "./SecondaryTabs";
import { playNotificationBeep } from "./sound";
import type {
  DashboardTab,
  DashboardUser,
  OrderRecord,
  OrderStats,
  PublicConfig,
  ServiceItem,
} from "./types";

const TABS: Array<{ id: DashboardTab; label: string; icon: typeof ShoppingBag }> = [
  { id: "service", label: "Service Selection", icon: ShoppingBag },
  { id: "orders", label: "Order History", icon: History },
  { id: "child-panel", label: "Child Panel", icon: Layers },
  { id: "stats", label: "Query Statistics", icon: BarChart3 },
  { id: "balance", label: "Balance History", icon: Receipt },
  { id: "settings", label: "Settings", icon: SettingsIcon },
  { id: "affiliate", label: "Affiliate", icon: Users },
];

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const initialTab = (searchParams.get("tab") as DashboardTab) || "service";
  const [tab, setTab] = useState<DashboardTab>(
    TABS.some((t) => t.id === initialTab) ? initialTab : "service"
  );

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [stats, setStats] = useState<OrderStats>({
    totalOrders: 0,
    completedCount: 0,
    activeCount: 0,
    cancelledCount: 0,
    smsReceivedCount: 0,
    totalSpent: 0,
    successRate: 0,
  });

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const knownCodesRef = useRef<Record<number, string | null>>({});

  const loadMe = useCallback(async () => {
    const res = await fetch("/api/auth/me");
    if (res.status === 401) {
      router.replace("/login");
      return null;
    }
    const data = await res.json();
    setUser(data.user);
    setConfig(data.config);
    return data.user as DashboardUser;
  }, [router]);

  const loadCatalog = useCallback(async (forceRefresh = false) => {
    setLoadingCatalog(true);
    try {
      const res = await fetch(`/api/catalog/services${forceRefresh ? "?refresh=1" : ""}`);
      const data = await res.json();
      const list: ServiceItem[] = Array.isArray(data.services) ? data.services : [];
      setServices(list);
      setSelectedService((prev) => prev || list.find((s) => s.code === "tg") || list[0] || null);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadOrders = useCallback(
    async (sync = false) => {
      const res = await fetch(`/api/orders${sync ? "?sync=1" : ""}`);
      if (!res.ok) return;
      const data = await res.json();
      const list: OrderRecord[] = data.orders || [];

      for (const ord of list) {
        const prev = knownCodesRef.current[ord.id];
        if (prev !== undefined && !prev && ord.otpCode) {
          if (user?.soundOnCode) playNotificationBeep("code");
          showToast(`OTP received for ${ord.serviceName}: ${ord.otpCode}`, "success");
        }
        knownCodesRef.current[ord.id] = ord.otpCode;
      }

      setOrders(list);
      if (data.stats) setStats(data.stats);
      if (typeof data.balance === "number") {
        setUser((u) => (u ? { ...u, balance: data.balance } : u));
      }
    },
    [showToast, user?.soundOnCode]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      const me = await loadMe();
      if (!mounted || !me) return;
      await Promise.all([loadCatalog(false), loadOrders(false)]);
      if (mounted) setLoadingInit(false);
    })();
    return () => {
      mounted = false;
    };
  }, [loadCatalog, loadMe, loadOrders]);

  const activeOrders = useMemo(
    () => orders.filter((o) => ["pending", "active", "waiting_next"].includes(o.status)),
    [orders]
  );

  useEffect(() => {
    if (activeOrders.length === 0) return;
    const interval = setInterval(() => {
      loadOrders(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [activeOrders.length, loadOrders]);

  async function handleCurrencyChange(currency: string) {
    setUser((u) => (u ? { ...u, currency } : u));
    await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currency }),
    });
  }

  async function handleSoundToggle(field: "soundOnCode" | "soundOnNumber", val: boolean) {
    setUser((u) => (u ? { ...u, [field]: val } : u));
    await fetch("/api/settings/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: val }),
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleRepeatOrder(serviceCode: string, countryCode: string) {
    const res = await fetch("/api/orders/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service: serviceCode,
        country: countryCode === "any" ? undefined : countryCode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Repeat order failed", "error");
      return;
    }
    if (user?.soundOnNumber) playNotificationBeep("number");
    showToast(`Number acquired: ${data.order.phoneNumber}`, "success");
    setTab("service");
    loadOrders(false);
    loadMe();
  }

  if (loadingInit || !user || !config) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="risx-card p-6 text-sm font-semibold">Loading RISX-SMS Dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Global Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6">
            <BrandLogo href="/" />
            <nav className="hidden xl:flex items-center gap-5 text-xs font-semibold" style={{ color: "var(--muted)" }}>
              <button onClick={() => setTab("service")} className="hover:opacity-80 cursor-pointer">
                Pricing
              </button>
              <Link href="/docs" className="hover:opacity-80">
                API
              </Link>
              <Link href="/faq" className="hover:opacity-80">
                FAQ
              </Link>
              <Link href="/earn" className="hover:opacity-80">
                Earn with us
              </Link>
              <button onClick={() => setTab("affiliate")} className="hover:opacity-80 cursor-pointer">
                Affiliate programs
              </button>
              <button onClick={() => setTab("child-panel")} className="hover:opacity-80 cursor-pointer">
                Child Panel
              </button>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1"
                  style={{
                    backgroundColor: "color-mix(in srgb, var(--primary) 18%, transparent)",
                    color: "var(--primary)",
                  }}
                >
                  <Shield className="w-3.5 h-3.5" /> Admin
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              title="Toggle light/dark mode"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <select
              value={user.currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="h-9 px-2.5 rounded-lg border text-xs font-bold outline-none cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg)" }}
              aria-label="Currency"
            >
              {Object.entries(CURRENCY_META).map(([code, m]) => (
                <option key={code} value={code}>
                  {m.label}
                </option>
              ))}
            </select>

            <div
              className="h-9 rounded-lg border flex items-center overflow-hidden"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
            >
              <span className="px-2.5 text-xs font-extrabold" style={{ color: "var(--green)" }}>
                {formatMoney(user.balance, user.currency)}
              </span>
              <button
                onClick={() => setDepositOpen(true)}
                className="risx-btn-primary h-full px-3 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" /> Deposit
              </button>
            </div>

            <button
              onClick={() => setSoundOpen(true)}
              className="hidden sm:flex w-9 h-9 rounded-lg border items-center justify-center cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              title="Sound notifications"
            >
              <Volume2 className="w-4 h-4" />
            </button>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="h-9 px-2.5 rounded-lg border flex items-center gap-2 text-xs font-bold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-black"
                  style={{ background: "var(--gradient-btn)" }}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 risx-card p-2 space-y-1 z-50"
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <div className="px-3 py-2 border-b" style={{ borderColor: "var(--border)" }}>
                    <div className="font-bold text-xs truncate">{user.name}</div>
                    <div className="text-[11px] truncate" style={{ color: "var(--muted)" }}>
                      {user.email}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setDepositOpen(true);
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" /> Wallet & Deposit
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setTab("balance");
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" /> Gift Code
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setTab("settings");
                    }}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <SettingsIcon className="w-3.5 h-3.5" /> Settings
                  </button>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold hover:bg-white/5 flex items-center gap-2"
                      style={{ color: "var(--primary)" }}
                    >
                      <Shield className="w-3.5 h-3.5" /> Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                    style={{ color: "var(--red)" }}
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: "Total Orders", value: stats.totalOrders, accent: "var(--fg)" },
            { label: "SMS Received", value: stats.smsReceivedCount, accent: "var(--secondary)" },
            { label: "Success Rate", value: `${stats.successRate}%`, accent: "var(--primary)" },
            { label: "Balance", value: formatMoney(user.balance, user.currency), accent: "var(--green)" },
          ].map((k) => (
            <div key={k.label} className="risx-card p-4">
              <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                {k.label}
              </div>
              <div className="text-2xl font-black mt-1" style={{ color: k.accent }}>
                {k.value}
              </div>
            </div>
          ))}
        </div>

        {/* 7 Horizontal Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shrink-0 ${
                  active ? "risx-btn-primary border-transparent" : ""
                }`}
                style={
                  active
                    ? undefined
                    : {
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        color: "var(--fg)",
                      }
                }
              >
                <t.icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {tab === "service" && (
          <ServiceSelectionTab
            user={user}
            config={config}
            services={services}
            selectedService={selectedService}
            onSelectService={setSelectedService}
            activeOrders={activeOrders}
            onOrderPurchased={() => {
              if (user.soundOnNumber) playNotificationBeep("number");
              loadOrders(false);
              loadMe();
            }}
            onOrderUpdated={() => {
              loadOrders(false);
              loadMe();
            }}
            onViewAllOrders={() => setTab("orders")}
            onRefreshCatalog={() => loadCatalog(true)}
            loadingCatalog={loadingCatalog}
          />
        )}

        {tab === "orders" && (
          <OrderHistoryTab
            user={user}
            orders={orders}
            stats={stats}
            onRefresh={() => loadOrders(true)}
            onRepeatOrder={handleRepeatOrder}
          />
        )}

        {tab === "child-panel" && <ChildPanelTab user={user} />}

        {tab === "stats" && <QueryStatisticsTab user={user} orders={orders} stats={stats} />}

        {tab === "balance" && (
          <BalanceHistoryTab
            user={user}
            onOpenDeposit={() => setDepositOpen(true)}
            onBalanceChanged={() => loadMe()}
          />
        )}

        {tab === "settings" && (
          <SettingsTab user={user} onUserUpdated={() => loadMe()} onLogout={handleLogout} />
        )}

        {tab === "affiliate" && <AffiliateTab user={user} config={config} />}
      </main>

      {/* Floating Support Button */}
      <Link
        href="/contact"
        className="fixed bottom-5 left-5 z-30 risx-btn-primary px-4 py-2.5 rounded-full text-xs font-bold inline-flex items-center gap-2 shadow-2xl"
      >
        <MessageCircle className="w-4 h-4" /> Support
      </Link>

      <DepositModal
        open={depositOpen}
        onClose={() => setDepositOpen(false)}
        user={user}
        config={config}
        onSubmitted={() => {
          loadMe();
          setTab("balance");
        }}
      />

      <SoundModal
        open={soundOpen}
        onClose={() => setSoundOpen(false)}
        soundOnCode={user.soundOnCode}
        soundOnNumber={user.soundOnNumber}
        onChange={handleSoundToggle}
      />
    </div>
  );
}
