"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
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
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { DashboardSkeleton, SkeletonRows } from "@/components/LoadingScreen";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";
import { CURRENCY_META, formatMoney } from "@/lib/currency";
import { formatPhoneWithCountryCode } from "@/lib/phone";
import { ServiceSelectionTab } from "./ServiceSelectionTab";
import { playNotificationBeep } from "./sound";
import type {
  CountryOffer,
  DashboardTab,
  DashboardUser,
  OrderRecord,
  OrderStats,
  PublicConfig,
  ServiceItem,
} from "./types";

const TabFallback = () => (
  <div className="risx-panel p-5">
    <SkeletonRows count={5} />
  </div>
);

const DepositModal = dynamic(
  () => import("./DepositAndSoundModals").then((m) => m.DepositModal),
  { ssr: false }
);
const SoundModal = dynamic(
  () => import("./DepositAndSoundModals").then((m) => m.SoundModal),
  { ssr: false }
);
const OrderHistoryTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.OrderHistoryTab),
  { loading: TabFallback }
);
const ChildPanelTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.ChildPanelTab),
  { loading: TabFallback }
);
const QueryStatisticsTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.QueryStatisticsTab),
  { loading: TabFallback }
);
const BalanceHistoryTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.BalanceHistoryTab),
  { loading: TabFallback }
);
const SettingsTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.SettingsTab),
  { loading: TabFallback }
);
const AffiliateTab = dynamic(
  () => import("./SecondaryTabs").then((m) => m.AffiliateTab),
  { loading: TabFallback }
);

const WORKSPACE_TABS: Array<{ id: DashboardTab; label: string; icon: typeof ShoppingBag }> = [
  { id: "service", label: "Service selection", icon: ShoppingBag },
  { id: "orders", label: "Order history", icon: History },
  { id: "stats", label: "Statistics", icon: BarChart3 },
  { id: "child-panel", label: "Child panel", icon: Layers },
];

const ACCOUNT_TABS: Array<{ id: DashboardTab; label: string; icon: typeof ShoppingBag }> = [
  { id: "balance", label: "Balance history", icon: Receipt },
  { id: "affiliate", label: "Affiliate", icon: Users },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const ALL_TABS = [...WORKSPACE_TABS, ...ACCOUNT_TABS];

export function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const initialTab = (searchParams.get("tab") as DashboardTab) || "service";
  const [tab, setTab] = useState<DashboardTab>(
    ALL_TABS.some((t) => t.id === initialTab) ? initialTab : "service"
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
  const [initialCountryOffers, setInitialCountryOffers] = useState<{
    serviceCode: string;
    offers: CountryOffer[];
  } | null>(null);
  const [depositOpen, setDepositOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const knownCodesRef = useRef<Record<number, string | null>>({});
  const soundOnCodeRef = useRef<boolean>(false);

  useEffect(() => {
    soundOnCodeRef.current = Boolean(user?.soundOnCode);
  }, [user?.soundOnCode]);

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
          if (soundOnCodeRef.current) playNotificationBeep("code");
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
    [showToast]
  );

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [me, , , tgCountries] = await Promise.all([
        loadMe(),
        loadCatalog(false),
        loadOrders(false),
        fetch("/api/catalog/countries?service=tg")
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);
      if (!mounted || !me) return;
      if (tgCountries && Array.isArray(tgCountries.offers)) {
        setInitialCountryOffers({ serviceCode: "tg", offers: tgCountries.offers });
      }
      setLoadingInit(false);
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
    const pollIfVisible = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadOrders(true);
    };
    const interval = setInterval(pollIfVisible, 5000);
    const onVisibility = () => {
      if (!document.hidden) loadOrders(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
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
    const formatted = formatPhoneWithCountryCode(
      data.order.phoneNumber,
      data.order.countryCode,
      data.order.countryName
    );
    showToast(`Number assigned: ${formatted || data.order.phoneNumber}`, "success");
    setTab("service");
    loadOrders(false);
    loadMe();
  }

  if (loadingInit || !user || !config) {
    return <DashboardSkeleton />;
  }

  const currentTabTitle = ALL_TABS.find((t) => t.id === tab)?.label || "Workspace";

  const sidebarContent = (
    <div className="flex flex-col h-full p-4">
      <div className="h-10 flex items-center justify-between px-2">
        <BrandLogo href="/" />
        <button
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
          style={{ color: "var(--muted)" }}
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" strokeWidth={1.5} />
        </button>
      </div>

      <div className="mt-6 mb-2 px-2 text-xs" style={{ color: "var(--muted)" }}>
        Workspace
      </div>
      <nav className="space-y-1">
        {WORKSPACE_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setMobileNavOpen(false);
              }}
              className="w-full h-9 px-2.5 rounded-lg border flex items-center justify-between text-sm transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? "var(--card-2)" : "transparent",
                borderColor: active ? "var(--border-2)" : "transparent",
                color: active ? "var(--fg)" : "var(--fg-2)",
              }}
            >
              <span className="flex items-center gap-2.5">
                <t.icon
                  className="w-4 h-4 shrink-0"
                  strokeWidth={1.5}
                  style={{ color: active ? "var(--primary)" : "var(--muted)" }}
                />
                <span className={active ? "font-medium" : "font-normal"}>{t.label}</span>
              </span>
              {t.id === "service" && activeOrders.length > 0 && (
                <span className="text-xs font-mono num" style={{ color: "var(--green)" }}>
                  {activeOrders.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 mb-2 px-2 text-xs" style={{ color: "var(--muted)" }}>
        Account
      </div>
      <nav className="space-y-1">
        {ACCOUNT_TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setMobileNavOpen(false);
              }}
              className="w-full h-9 px-2.5 rounded-lg border flex items-center gap-2.5 text-sm transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? "var(--card-2)" : "transparent",
                borderColor: active ? "var(--border-2)" : "transparent",
                color: active ? "var(--fg)" : "var(--fg-2)",
              }}
            >
              <t.icon
                className="w-4 h-4 shrink-0"
                strokeWidth={1.5}
                style={{ color: active ? "var(--primary)" : "var(--muted)" }}
              />
              <span className={active ? "font-medium" : "font-normal"}>{t.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-6 mb-2 px-2 text-xs" style={{ color: "var(--muted)" }}>
        Resources
      </div>
      <div className="space-y-1">
        <Link
          href="/docs"
          className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm transition-colors hover:bg-[var(--card-2)]"
          style={{ color: "var(--fg-2)" }}
        >
          <BookOpen className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          <span>API documentation</span>
        </Link>
        <Link
          href="/contact"
          className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm transition-colors hover:bg-[var(--card-2)]"
          style={{ color: "var(--fg-2)" }}
        >
          <MessageCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          <span>Support</span>
        </Link>
        {user.role === "ADMIN" && (
          <Link
            href="/admin"
            className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm transition-colors hover:bg-[var(--card-2)]"
            style={{ color: "var(--primary)" }}
          >
            <Shield className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="font-medium">Admin panel</span>
          </Link>
        )}
      </div>

      <div
        className="mt-auto pt-4 border-t space-y-2"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="px-2 flex items-center justify-between text-xs">
          <span style={{ color: "var(--muted)" }}>Balance</span>
          <span className="font-mono font-medium num" style={{ color: "var(--green)" }}>
            {formatMoney(user.balance, user.currency)}
          </span>
        </div>
        <button
          onClick={() => setDepositOpen(true)}
          className="w-full risx-btn-primary h-9 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Wallet className="w-3.5 h-3.5" strokeWidth={1.5} /> Add funds
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-60 shrink-0 border-r sticky top-0 h-screen"
        style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            className="relative w-64 max-w-[80vw] h-full border-r z-10"
            style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-30 h-14 border-b px-4 sm:px-6 flex items-center justify-between gap-3 backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <h1 className="text-sm sm:text-base font-medium truncate">{currentTabTitle}</h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>

            <select
              value={user.currency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="h-8 px-2.5 rounded-lg border text-xs font-mono outline-none cursor-pointer"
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
              className="h-8 rounded-lg border flex items-center overflow-hidden"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
            >
              <span className="px-2.5 text-xs font-mono font-medium num" style={{ color: "var(--green)" }}>
                {formatMoney(user.balance, user.currency)}
              </span>
              <button
                onClick={() => setDepositOpen(true)}
                className="risx-btn-primary h-full px-3 rounded-none text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" strokeWidth={1.5} /> Deposit
              </button>
            </div>

            <button
              onClick={() => setSoundOpen(true)}
              className="hidden sm:flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer hover:bg-[var(--card-2)]"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
              title="Sound notifications"
              aria-label="Sound notifications"
            >
              <Volume2 className="w-4 h-4" strokeWidth={1.5} />
            </button>

            <div className="relative">
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="h-8 px-2.5 rounded-lg border flex items-center gap-2 text-xs font-medium cursor-pointer hover:bg-[var(--card-2)]"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
              >
                <span
                  className="w-5 h-5 rounded flex items-center justify-center text-xs font-medium"
                  style={{ backgroundColor: "var(--card-2)", color: "var(--primary)" }}
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[90px] truncate">{user.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" strokeWidth={1.5} />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 risx-card p-2 space-y-1 z-50"
                  style={{ boxShadow: "var(--shadow-float)" }}
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <div className="px-3 py-2 border-b" style={{ borderColor: "var(--border)" }}>
                    <div className="font-medium text-xs truncate">{user.name}</div>
                    <div className="text-xs truncate" style={{ color: "var(--muted)" }}>
                      {user.email}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setDepositOpen(true);
                    }}
                    className="w-full px-3 h-8 rounded-lg text-left text-xs hover:bg-[var(--card-2)] flex items-center gap-2 cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" strokeWidth={1.5} /> Wallet &amp; deposit
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setTab("balance");
                    }}
                    className="w-full px-3 h-8 rounded-lg text-left text-xs hover:bg-[var(--card-2)] flex items-center gap-2 cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" strokeWidth={1.5} /> Gift code
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      setTab("settings");
                    }}
                    className="w-full px-3 h-8 rounded-lg text-left text-xs hover:bg-[var(--card-2)] flex items-center gap-2 cursor-pointer"
                  >
                    <SettingsIcon className="w-3.5 h-3.5" strokeWidth={1.5} /> Settings
                  </button>
                  {user.role === "ADMIN" && (
                    <Link
                      href="/admin"
                      className="w-full px-3 h-8 rounded-lg text-left text-xs hover:bg-[var(--card-2)] flex items-center gap-2"
                      style={{ color: "var(--primary)" }}
                    >
                      <Shield className="w-3.5 h-3.5" strokeWidth={1.5} /> Admin panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="w-full px-3 h-8 rounded-lg text-left text-xs hover:bg-[var(--card-2)] flex items-center gap-2 cursor-pointer"
                    style={{ color: "var(--red)" }}
                  >
                    <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* 4 Compact Numeric KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              { label: "Total orders", value: stats.totalOrders, color: "var(--fg)" },
              { label: "SMS received", value: stats.smsReceivedCount, color: "var(--fg)" },
              { label: "Success rate", value: `${stats.successRate}%`, color: "var(--primary)" },
              { label: "Balance", value: formatMoney(user.balance, user.currency), color: "var(--green)" },
            ].map((k) => (
              <div key={k.label} className="risx-card p-4">
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  {k.label}
                </div>
                <div className="text-2xl font-mono font-medium mt-1.5 num" style={{ color: k.color }}>
                  {k.value}
                </div>
              </div>
            ))}
          </div>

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
              initialCountryOffers={initialCountryOffers}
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
      </div>

      {depositOpen && (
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
      )}

      {soundOpen && (
        <SoundModal
          open={soundOpen}
          onClose={() => setSoundOpen(false)}
          soundOnCode={user.soundOnCode}
          soundOnNumber={user.soundOnNumber}
          onChange={handleSoundToggle}
        />
      )}
    </div>
  );
}
