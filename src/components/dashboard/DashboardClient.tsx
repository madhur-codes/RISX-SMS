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
  Plus,
  LayoutGrid,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { DashboardSkeleton, SkeletonRows } from "@/components/LoadingScreen";
import { useTheme } from "@/components/ThemeProvider";
import { useToast } from "@/components/ToastProvider";
import { CURRENCY_META, formatMoney } from "@/lib/currency";
import { formatPhoneWithCountryCode } from "@/lib/phone";
import { ServiceSelectionTab } from "./ServiceSelectionTab";
import type { PendingPurchasePreview } from "./OrderModal";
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
const OrderModal = dynamic(
  () => import("./OrderModal").then((m) => m.OrderModal),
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
  const [totalServicesCount, setTotalServicesCount] = useState(0);
  const [prefetchedOffers, setPrefetchedOffers] = useState<Record<string, CountryOffer[]>>({});
  const [depositOpen, setDepositOpen] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [actingOrderId, setActingOrderId] = useState<number | null>(null);
  const [orderPopup, setOrderPopup] = useState<{
    open: boolean;
    pending: PendingPurchasePreview | null;
    orderId: number | null;
  }>({ open: false, pending: null, orderId: null });

  const knownCodesRef = useRef<Record<number, string | null>>({});
  const soundOnCodeRef = useRef<boolean>(false);
  const fullCatalogLoadedRef = useRef<boolean>(false);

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
      setTotalServicesCount(typeof data.totalCount === "number" ? data.totalCount : list.length);
      fullCatalogLoadedRef.current = true;
      setSelectedService((prev) => prev || list.find((s) => s.code === "wa") || list[0] || null);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const ensureFullCatalog = useCallback(async () => {
    if (fullCatalogLoadedRef.current) return;
    fullCatalogLoadedRef.current = true;
    try {
      const res = await fetch("/api/catalog/services");
      if (!res.ok) {
        fullCatalogLoadedRef.current = false;
        return;
      }
      const data = await res.json();
      const list: ServiceItem[] = Array.isArray(data.services) ? data.services : [];
      if (list.length > 0) {
        setServices(list);
        setTotalServicesCount(typeof data.totalCount === "number" ? data.totalCount : list.length);
      }
    } catch {
      fullCatalogLoadedRef.current = false;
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
      const res = await fetch("/api/dashboard/init").catch(() => null);
      if (!mounted) return;
      if (!res || res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) {
        setLoadingInit(false);
        return;
      }
      const data = await res.json();
      if (!mounted) return;

      const list: ServiceItem[] = Array.isArray(data.services) ? data.services : [];
      const orderList: OrderRecord[] = Array.isArray(data.orders) ? data.orders : [];
      for (const ord of orderList) {
        knownCodesRef.current[ord.id] = ord.otpCode;
      }

      setUser(data.user);
      setConfig(data.config);
      setServices(list);
      setTotalServicesCount(
        typeof data.totalServices === "number" ? data.totalServices : list.length
      );
      setSelectedService((prev) => prev || list.find((s) => s.code === "wa") || list[0] || null);
      setOrders(orderList);
      if (data.stats) setStats(data.stats);
      if (data.prefetchedOffers && typeof data.prefetchedOffers === "object") {
        setPrefetchedOffers(data.prefetchedOffers);
      }
      setLoadingInit(false);
    })();
    return () => {
      mounted = false;
    };
  }, [router]);

  const activeOrders = useMemo(
    () => orders.filter((o) => ["pending", "active", "waiting_next"].includes(o.status)),
    [orders]
  );

  const popupOrder = useMemo(
    () => (orderPopup.orderId ? orders.find((o) => o.id === orderPopup.orderId) ?? null : null),
    [orderPopup.orderId, orders]
  );

  const upsertOrderInState = useCallback(
    (incoming: OrderRecord, nextBalance?: number) => {
      const prevKnownCode = knownCodesRef.current[incoming.id];
      if (prevKnownCode !== undefined && !prevKnownCode && incoming.otpCode) {
        if (soundOnCodeRef.current) playNotificationBeep("code");
        showToast(`OTP received for ${incoming.serviceName}: ${incoming.otpCode}`, "success");
      }
      knownCodesRef.current[incoming.id] = incoming.otpCode;

      if (typeof nextBalance === "number") {
        setUser((u) => (u ? { ...u, balance: nextBalance } : u));
      }

      setOrders((prev) => {
        const existing = prev.find((o) => o.id === incoming.id);
        const nextList = existing
          ? prev.map((o) => (o.id === incoming.id ? incoming : o))
          : [incoming, ...prev];

        setStats((s) => {
          let { totalOrders, completedCount, activeCount, cancelledCount, smsReceivedCount, totalSpent } = s;
          const isActiveStatus = (st: string) => ["pending", "active", "waiting_next"].includes(st);

          if (!existing) {
            totalOrders += 1;
            if (isActiveStatus(incoming.status)) activeCount += 1;
            if (!incoming.refunded) totalSpent = Math.round((totalSpent + incoming.sellPrice) * 100) / 100;
            if (incoming.otpCode) smsReceivedCount += 1;
          } else {
            const wasActive = isActiveStatus(existing.status);
            const nowActive = isActiveStatus(incoming.status);
            if (wasActive && !nowActive) {
              activeCount = Math.max(0, activeCount - 1);
              if (incoming.status === "completed") completedCount += 1;
              if (["cancelled", "expired", "failed"].includes(incoming.status)) cancelledCount += 1;
            }
            if (!existing.refunded && incoming.refunded) {
              totalSpent = Math.max(0, Math.round((totalSpent - incoming.sellPrice) * 100) / 100);
            }
            if (!existing.otpCode && incoming.otpCode) {
              smsReceivedCount += 1;
            }
          }

          const successRate =
            totalOrders > 0 ? Math.round((smsReceivedCount / totalOrders) * 1000) / 10 : 0;
          return {
            totalOrders,
            completedCount,
            activeCount,
            cancelledCount,
            smsReceivedCount,
            totalSpent,
            successRate,
          };
        });

        return nextList;
      });
    },
    [showToast]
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

  useEffect(() => {
    if (
      !orderPopup.open ||
      !popupOrder ||
      popupOrder.otpCode ||
      !["pending", "active", "waiting_next"].includes(popupOrder.status)
    ) {
      return;
    }

    const pollFocusedOrder = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      try {
        const res = await fetch(`/api/orders/${popupOrder.id}/status`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.order) {
          upsertOrderInState(
            data.order,
            typeof data.balance === "number" ? data.balance : undefined
          );
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    const interval = setInterval(pollFocusedOrder, 2500);
    return () => clearInterval(interval);
  }, [orderPopup.open, popupOrder, upsertOrderInState]);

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

  function handleBuyStart(pending: PendingPurchasePreview) {
    setOrderPopup({ open: true, pending, orderId: null });
  }

  function handleBuyFailed() {
    setOrderPopup({ open: false, pending: null, orderId: null });
  }

  function handleOrderPurchased(order: OrderRecord, nextBalance?: number) {
    if (user?.soundOnNumber) playNotificationBeep("number");
    upsertOrderInState(order, nextBalance);
    setOrderPopup({ open: true, pending: null, orderId: order.id });
  }

  async function handleOrderAction(orderId: number, status: number) {
    setActingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        const extra = data.waitSeconds ? ` (wait ${data.waitSeconds}s)` : "";
        showToast(`${data.error || data.code || "Action failed"}${extra}`, "error");
        return;
      }
      if (data.order) {
        upsertOrderInState(
          data.order,
          typeof data.balance === "number" ? data.balance : undefined
        );
      } else if (typeof data.balance === "number") {
        setUser((u) => (u ? { ...u, balance: data.balance } : u));
      }
      if (orderPopup.open && orderPopup.orderId === orderId && (status === -1 || status === 8 || status === 6)) {
        setOrderPopup({ open: false, pending: null, orderId: null });
      }
      showToast(
        status === -1 || status === 8
          ? "Order cancelled and refunded"
          : status === 3
          ? "Waiting for next SMS"
          : "Order completed",
        "success"
      );
    } catch {
      showToast("Failed to update order", "error");
    } finally {
      setActingOrderId(null);
    }
  }

  async function handleReget(orderId: number) {
    setActingOrderId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}/reget`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Re-get failed", "error");
        return;
      }
      const formatted = formatPhoneWithCountryCode(
        data.order.phoneNumber,
        data.order.countryCode,
        data.order.countryName
      );
      showToast(`Number re-assigned: ${formatted || data.order.phoneNumber}`, "success");
      handleOrderPurchased(
        data.order,
        typeof data.balance === "number" ? data.balance : undefined
      );
    } catch {
      showToast("Failed to re-get number", "error");
    } finally {
      setActingOrderId(null);
    }
  }

  async function handleRepeatOrder(serviceCode: string, countryCode: string) {
    const svc = services.find((s) => s.code === serviceCode);
    setOrderPopup({
      open: true,
      pending: {
        serviceCode,
        serviceName: svc?.name || serviceCode.toUpperCase(),
        countryCode,
        countryName: countryCode === "any" ? "Any Country" : `Country #${countryCode}`,
        price: svc?.price,
      },
      orderId: null,
    });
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
      handleBuyFailed();
      showToast(data.error || "Repeat order failed", "error");
      return;
    }
    const formatted = formatPhoneWithCountryCode(
      data.order.phoneNumber,
      data.order.countryCode,
      data.order.countryName
    );
    showToast(`Number assigned: ${formatted || data.order.phoneNumber}`, "success");
    handleOrderPurchased(data.order, typeof data.balance === "number" ? data.balance : undefined);
    setTab("service");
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
        {/* Desktop Header */}
        <header
          className="hidden lg:flex sticky top-0 z-30 h-14 border-b px-6 items-center justify-between gap-3 md:backdrop-blur-md"
          style={{
            backgroundColor: "color-mix(in srgb, var(--bg) 90%, transparent)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-base font-medium truncate">{currentTabTitle}</h1>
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

        {/* Dedicated Mobile Compact Header (No heavy blur for smooth 60fps scroll) */}
        <header
          className="flex lg:hidden sticky top-0 z-30 h-14 border-b px-3.5 items-center justify-between gap-2"
          style={{
            backgroundColor: "var(--bg-deep)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer shrink-0"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <span className="text-sm font-medium truncate">{currentTabTitle}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" strokeWidth={1.5} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.5} />
              )}
            </button>
            <button
              onClick={() => setDepositOpen(true)}
              className="h-8 px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-mono font-medium num cursor-pointer"
              style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
            >
              <span style={{ color: "var(--green)" }}>{formatMoney(user.balance, user.currency)}</span>
              <span
                className="w-4 h-4 rounded flex items-center justify-center"
                style={{ backgroundColor: "var(--primary)", color: "#ffffff" }}
              >
                <Plus className="w-3 h-3" strokeWidth={2} />
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 lg:py-6 pb-24 lg:pb-6 space-y-4 lg:space-y-6">
          {/* Mobile Compact 1-Row Telemetry Strip */}
          <div
            className="flex lg:hidden items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-mono num"
            style={{ backgroundColor: "var(--card)", borderColor: "var(--border)", color: "var(--fg-2)" }}
          >
            <span>Orders {stats.totalOrders}</span>
            <span>SMS {stats.smsReceivedCount}</span>
            <span style={{ color: "var(--primary)" }}>{stats.successRate}% rate</span>
            <button
              onClick={() => setDepositOpen(true)}
              className="font-sans font-medium"
              style={{ color: "var(--green)" }}
            >
              + Add funds
            </button>
          </div>

          {/* Desktop 4 Compact Numeric KPI Cards */}
          <div className="hidden lg:grid grid-cols-4 gap-3.5">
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
              actingOrderId={actingOrderId}
              onBuyStart={handleBuyStart}
              onBuyFailed={handleBuyFailed}
              onOrderPurchased={handleOrderPurchased}
              onOrderAction={handleOrderAction}
              onOrderReget={handleReget}
              onOpenOrderPopup={(id) =>
                setOrderPopup({ open: true, pending: null, orderId: id })
              }
              onViewAllOrders={() => setTab("orders")}
              onRefreshCatalog={() => loadCatalog(true)}
              loadingCatalog={loadingCatalog}
              prefetchedOffers={prefetchedOffers}
              totalServicesCount={totalServicesCount}
              onEnsureFullCatalog={ensureFullCatalog}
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
            <SettingsTab
              user={user}
              config={config}
              onUserUpdated={() => loadMe()}
              onLogout={handleLogout}
            />
          )}

          {tab === "affiliate" && <AffiliateTab user={user} config={config} />}
        </main>
      </div>

      {/* Dedicated Mobile Bottom Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t grid grid-cols-4 h-16 px-2"
        style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
        aria-label="Mobile navigation"
      >
        {(
          [
            { id: "service", label: "Buy", icon: ShoppingBag, badge: activeOrders.length },
            { id: "orders", label: "Orders", icon: History, badge: 0 },
            { id: "balance", label: "Wallet", icon: Wallet, badge: 0 },
          ] as const
        ).map((item) => {
          const active = tab === item.id && !mobileMoreOpen;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setMobileMoreOpen(false);
                setTab(item.id);
              }}
              className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer relative"
              style={{ color: active ? "var(--primary)" : "var(--muted)" }}
            >
              <div className="relative">
                <item.icon className="w-5 h-5" strokeWidth={1.5} />
                {item.badge > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2 px-1 min-w-[16px] h-4 rounded-full text-[10px] font-mono num flex items-center justify-center"
                    style={{ backgroundColor: "var(--green)", color: "#0b0d14" }}
                  >
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen((v) => !v)}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer"
          style={{
            color:
              mobileMoreOpen || ["stats", "affiliate", "child-panel", "settings"].includes(tab)
                ? "var(--primary)"
                : "var(--muted)",
          }}
        >
          <LayoutGrid className="w-5 h-5" strokeWidth={1.5} />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Bottom Sheet */}
      {mobileMoreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMoreOpen(false)} />
          <div
            className="relative z-10 rounded-t-2xl border-t p-4 pb-8 space-y-3"
            style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
          >
            <div className="flex items-center justify-between px-1 pb-2 border-b" style={{ borderColor: "var(--border)" }}>
              <div>
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  {user.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-lg border flex items-center justify-center"
                style={{ borderColor: "var(--border)", color: "var(--fg-2)" }}
                aria-label="Close menu"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: "stats", label: "Statistics", icon: BarChart3 },
                  { id: "affiliate", label: "Affiliate", icon: Users },
                  { id: "child-panel", label: "Child panel", icon: Layers },
                  { id: "settings", label: "Settings", icon: SettingsIcon },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    setMobileMoreOpen(false);
                  }}
                  className="risx-card-2 p-3 flex items-center gap-2.5 text-xs font-medium text-left"
                  style={{
                    borderColor: tab === item.id ? "var(--primary)" : "var(--border)",
                    color: tab === item.id ? "var(--primary)" : "var(--fg)",
                  }}
                >
                  <item.icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMoreOpen(false);
                  setSoundOpen(true);
                }}
                className="risx-card-2 p-2.5 flex items-center gap-2"
              >
                <Volume2 className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                <span>Sound alerts</span>
              </button>
              <Link
                href="/docs"
                onClick={() => setMobileMoreOpen(false)}
                className="risx-card-2 p-2.5 flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                <span>API docs</span>
              </Link>
              {user.role === "ADMIN" && (
                <Link
                  href="/admin"
                  onClick={() => setMobileMoreOpen(false)}
                  className="risx-card-2 p-2.5 flex items-center gap-2"
                  style={{ color: "var(--primary)" }}
                >
                  <Shield className="w-4 h-4" strokeWidth={1.5} />
                  <span>Admin panel</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="risx-card-2 p-2.5 flex items-center gap-2"
                style={{ color: "var(--red)" }}
              >
                <LogOut className="w-4 h-4" strokeWidth={1.5} />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}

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

      {orderPopup.open && (
        <OrderModal
          open={orderPopup.open}
          pending={orderPopup.pending}
          order={popupOrder}
          currency={user.currency}
          actingOrderId={actingOrderId}
          onClose={() => setOrderPopup({ open: false, pending: null, orderId: null })}
          onAction={handleOrderAction}
          onReget={handleReget}
        />
      )}
    </div>
  );
}
