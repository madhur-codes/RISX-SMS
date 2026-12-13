"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ChevronRight,
  ChevronDown,
  Copy,
  RefreshCw,
  ShoppingBag,
  AlertTriangle,
  Info,
  XCircle,
  CheckCircle2,
  RotateCcw,
  Clock,
  HelpCircle,
  Users,
  Globe,
} from "lucide-react";
import { formatMoney } from "@/lib/currency";
import { useToast } from "@/components/ToastProvider";
import type {
  CountryOffer,
  DashboardUser,
  OrderRecord,
  ProviderOffer,
  PublicConfig,
  ServiceItem,
} from "./types";

const TIPS = [
  { title: "Enter OTP quickly", desc: "Submit the virtual number promptly before provider timeout" },
  { title: "One-time use", desc: "Single-OTP numbers expire after delivering the first code" },
  { title: "Allow carrier delivery", desc: "Most codes arrive within 5–30 seconds; wait before cancelling" },
  { title: "Copy full number", desc: "Include the country dialing code when pasting into apps" },
  { title: "Automatic refund", desc: "Cancel after lock window for an instant full wallet refund" },
];

export function ServiceSelectionTab({
  user,
  config,
  services,
  selectedService,
  onSelectService,
  activeOrders,
  onOrderPurchased,
  onOrderUpdated,
  onViewAllOrders,
  onRefreshCatalog,
  loadingCatalog,
}: {
  user: DashboardUser;
  config: PublicConfig;
  services: ServiceItem[];
  selectedService: ServiceItem | null;
  onSelectService: (svc: ServiceItem) => void;
  activeOrders: OrderRecord[];
  onOrderPurchased: (order: OrderRecord) => void;
  onOrderUpdated: () => void;
  onViewAllOrders: () => void;
  onRefreshCatalog: () => void;
  loadingCatalog: boolean;
}) {
  const { showToast } = useToast();
  const [otpFilter, setOtpFilter] = useState<"all" | "single" | "multi">("all");
  const [serviceSearch, setServiceSearch] = useState("");
  const [showAllServices, setShowAllServices] = useState(false);

  const [offers, setOffers] = useState<CountryOffer[]>([]);
  const [loadedServiceCode, setLoadedServiceCode] = useState<string | null>(null);
  const loadingOffers = Boolean(selectedService && loadedServiceCode !== selectedService.code);
  const [countrySearch, setCountrySearch] = useState("");
  const [sortBy, setSortBy] = useState<"qty" | "price">("price");
  const [expandedCountry, setExpandedCountry] = useState<string | null>(null);
  const [providersByCountry, setProvidersByCountry] = useState<Record<string, ProviderOffer[]>>({});
  const [selectedOperator, setSelectedOperator] = useState<Record<string, string>>({});
  const [buyingKey, setBuyingKey] = useState<string | null>(null);
  const [actingOrderId, setActingOrderId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!selectedService) return;
    let active = true;
    const svcCode = selectedService.code;
    fetch(`/api/catalog/countries?service=${encodeURIComponent(svcCode)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setOffers(Array.isArray(d.offers) ? d.offers : []);
        setExpandedCountry(null);
        setLoadedServiceCode(svcCode);
      })
      .catch(() => {
        if (active) {
          setOffers([]);
          setLoadedServiceCode(svcCode);
        }
      });
    return () => {
      active = false;
    };
  }, [selectedService]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    const list = services.filter((s) => {
      if (otpFilter === "single" && s.multi_sms) return false;
      if (otpFilter === "multi" && !s.multi_sms) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q);
    });
    return showAllServices ? list : list.slice(0, 60);
  }, [services, otpFilter, serviceSearch, showAllServices]);

  const filteredOffers = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    const list = offers.filter(
      (o) =>
        !q ||
        o.country_name.toLowerCase().includes(q) ||
        o.country_code.toLowerCase().includes(q)
    );
    return [...list].sort((a, b) =>
      sortBy === "qty" ? b.qty - a.qty : a.price - b.price
    );
  }, [offers, countrySearch, sortBy]);

  const highDeliveryOffers = useMemo(() => {
    return [...offers].sort((a, b) => b.qty - a.qty).slice(0, 4);
  }, [offers]);

  const telegramPinned = useMemo(
    () => services.find((s) => s.code === "tg") || services[0] || null,
    [services]
  );

  async function toggleCountryExpand(countryCode: string) {
    if (expandedCountry === countryCode) {
      setExpandedCountry(null);
      return;
    }
    setExpandedCountry(countryCode);
    if (!selectedService || providersByCountry[countryCode]) return;
    try {
      const res = await fetch(
        `/api/catalog/providers?service=${encodeURIComponent(
          selectedService.code
        )}&country=${encodeURIComponent(countryCode)}`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.providers)) {
        setProvidersByCountry((prev) => ({ ...prev, [countryCode]: data.providers }));
      }
    } catch {
      // Ignore provider lookup errors
    }
  }

  async function handleBuy(serviceCode: string, countryCode: string, operator?: string) {
    const key = `${serviceCode}:${countryCode}:${operator || "any"}`;
    setBuyingKey(key);
    try {
      const res = await fetch("/api/orders/buy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: serviceCode,
          country: countryCode,
          operator: operator && operator !== "any" ? operator : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || data.code || "Purchase failed", "error");
        return;
      }
      showToast(`Number assigned: ${data.order.phoneNumber}`, "success");
      onOrderPurchased(data.order);
    } catch {
      showToast("Network error purchasing number", "error");
    } finally {
      setBuyingKey(null);
    }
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
      showToast(
        status === -1
          ? "Order cancelled and refunded"
          : status === 3
          ? "Waiting for next SMS"
          : "Order completed",
        "success"
      );
      onOrderUpdated();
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
      showToast(`Number re-assigned: ${data.order.phoneNumber}`, "success");
      onOrderPurchased(data.order);
    } catch {
      showToast("Failed to re-get number", "error");
    } finally {
      setActingOrderId(null);
    }
  }

  const noticeText = selectedService ? config.serviceNotices[selectedService.code] : undefined;

  return (
    <div className="space-y-6">
      {!config.upstreamConfigured && (
        <div
          className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          style={{
            backgroundColor: "color-mix(in srgb, var(--yellow) 10%, var(--card))",
            borderColor: "color-mix(in srgb, var(--yellow) 40%, transparent)",
          }}
        >
          <div className="flex items-start gap-3 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} style={{ color: "var(--yellow)" }} />
            <div>
              <div className="font-medium">Provider API key not configured</div>
              <div className="text-xs mt-0.5" style={{ color: "var(--fg-2)" }}>
                Showing sample catalog rates. Configure your provider key in Admin to enable live
                purchases.
              </div>
            </div>
          </div>
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="risx-btn-primary px-4 h-9 rounded-lg text-xs font-medium inline-flex items-center shrink-0"
            >
              Configure in Admin
            </Link>
          )}
        </div>
      )}

      {/* Active Orders Signal Panel */}
      <div className="risx-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: activeOrders.length > 0 ? "var(--green)" : "var(--muted)",
              }}
            />
            <div>
              <h3 className="font-medium text-base num">
                Active orders ({activeOrders.length})
              </h3>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Polls every 5 seconds for incoming SMS verification codes
              </p>
            </div>
          </div>
          <button
            onClick={onViewAllOrders}
            className="text-xs font-medium hover:underline cursor-pointer"
            style={{ color: "var(--primary)" }}
          >
            View all history
          </button>
        </div>

        {activeOrders.length === 0 ? (
          <div className="risx-card-2 p-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShoppingBag className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <div>
                <div className="text-sm font-medium">No active activations</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  Select a service and country below to assign a virtual number
                </div>
              </div>
            </div>
            <span className="text-xs font-mono hidden sm:inline" style={{ color: "var(--muted)" }}>
              20m window · auto-refund
            </span>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {activeOrders.map((ord) => {
              const secLeft = ord.expiresAt
                ? Math.max(0, Math.floor((new Date(ord.expiresAt).getTime() - nowMs) / 1000))
                : 0;
              const mins = Math.floor(secLeft / 60);
              const secs = secLeft % 60;
              const lockLeft = Math.max(
                0,
                ord.cancelLockSeconds -
                  Math.floor((nowMs - new Date(ord.createdAt).getTime()) / 1000)
              );

              return (
                <div key={ord.id} className="risx-card-2 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-sm">
                        {ord.serviceName} · {ord.countryName}
                      </div>
                      <div className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
                        #{ord.id} · {formatMoney(ord.sellPrice, user.currency)}
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded border text-xs font-mono num"
                      style={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        color: "var(--fg-2)",
                      }}
                    >
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
                    </span>
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 p-3 rounded-lg border"
                    style={{ backgroundColor: "var(--bg-deep)", borderColor: "var(--border)" }}
                  >
                    <code className="font-mono font-medium text-base num">
                      {ord.phoneNumber || "Assigning"}
                    </code>
                    {ord.phoneNumber && (
                      <button
                        onClick={async () => {
                          await navigator.clipboard.writeText(ord.phoneNumber || "");
                          showToast("Number copied", "success");
                        }}
                        className="px-2.5 h-7 rounded border text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[var(--card-2)]"
                        style={{ borderColor: "var(--border-2)", backgroundColor: "var(--card)" }}
                      >
                        <Copy className="w-3.5 h-3.5" strokeWidth={1.5} /> Copy
                      </button>
                    )}
                  </div>

                  {ord.otpCode ? (
                    <div
                      className="p-3 rounded-lg border flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: "var(--bg-deep)",
                        borderColor: "var(--green)",
                      }}
                    >
                      <div>
                        <div className="text-xs font-mono" style={{ color: "var(--green)" }}>
                          OTP received
                        </div>
                        <div className="text-xl font-mono font-semibold tracking-[0.14em] num mt-0.5">
                          {ord.otpCode}
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          await navigator.clipboard.writeText(ord.otpCode || "");
                          showToast("OTP copied", "success");
                        }}
                        className="risx-btn-primary px-3 h-8 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        Copy code
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs font-mono flex items-center gap-2" style={{ color: "var(--muted)" }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--primary)" }} />
                      Waiting for incoming SMS
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {!ord.otpCode && (
                      <button
                        disabled={actingOrderId === ord.id}
                        onClick={() => handleOrderAction(ord.id, -1)}
                        className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer num hover:bg-[var(--card)]"
                        style={{
                          borderColor: "var(--red)",
                          color: "var(--red)",
                        }}
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {lockLeft > 0 ? `Cancel (${lockLeft}s)` : "Cancel & refund"}
                      </button>
                    )}
                    {ord.multiSms && ord.otpCode && (
                      <>
                        <button
                          disabled={actingOrderId === ord.id}
                          onClick={() => handleOrderAction(ord.id, 3)}
                          className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card)]"
                          style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} /> Next SMS
                        </button>
                        <button
                          disabled={actingOrderId === ord.id}
                          onClick={() => handleReget(ord.id)}
                          className="px-3 h-8 rounded-lg border text-xs font-medium cursor-pointer hover:bg-[var(--card)]"
                          style={{ borderColor: "var(--border-2)", color: "var(--fg)" }}
                        >
                          Re-get
                        </button>
                      </>
                    )}
                    {ord.otpCode && (
                      <button
                        disabled={actingOrderId === ord.id}
                        onClick={() => handleOrderAction(ord.id, 6)}
                        className="px-3 h-8 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:bg-[var(--card)]"
                        style={{ borderColor: "var(--green)", color: "var(--green)" }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Complete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Split: Service Selection + Country Selection */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left: Service Selection */}
        <div className="lg:col-span-5 risx-panel p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-medium text-base">Service selection</h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Choose the app or website to verify
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAllServices((v) => !v)}
                className="px-2.5 h-8 rounded-lg border text-xs font-medium cursor-pointer num hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
              >
                {showAllServices ? "Show top 60" : `All (${services.length})`}
              </button>
              <button
                onClick={onRefreshCatalog}
                disabled={loadingCatalog}
                className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card-hover)]"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)", color: "var(--fg-2)" }}
                title="Refresh services"
                aria-label="Refresh services"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? "animate-spin" : ""}`} strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <div className="flex gap-1 p-1 rounded-lg" style={{ backgroundColor: "var(--card-2)" }}>
            {(
              [
                { id: "all", label: "All" },
                { id: "single", label: "Single OTP" },
                { id: "multi", label: "Multi OTP" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setOtpFilter(f.id)}
                className="flex-1 h-8 rounded-md text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: otpFilter === f.id ? "var(--card)" : "transparent",
                  color: otpFilter === f.id ? "var(--fg)" : "var(--muted)",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder="Search services"
              className="w-full pl-9 pr-3 h-9 rounded-lg border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          {telegramPinned && !serviceSearch && (
            <button
              onClick={() => onSelectService(telegramPinned)}
              className="w-full p-3 rounded-lg border flex items-center justify-between text-left transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  selectedService?.code === telegramPinned.code ? "var(--card-hover)" : "var(--card-2)",
                borderColor:
                  selectedService?.code === telegramPinned.code ? "var(--primary)" : "var(--border)",
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="w-8 h-8 rounded-md border flex items-center justify-center font-mono text-xs"
                  style={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border-2)",
                    color: "var(--fg-2)",
                  }}
                >
                  {telegramPinned.code.slice(0, 2)}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{telegramPinned.name}</span>
                    <span className="text-xs font-mono" style={{ color: "var(--primary)" }}>
                      Popular
                    </span>
                  </div>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>
                    {telegramPinned.multi_sms ? "Multi OTP" : "Single OTP"}
                  </span>
                </div>
              </div>
              <div className="font-mono font-medium text-sm num" style={{ color: "var(--green)" }}>
                {formatMoney(telegramPinned.price, user.currency)}
              </div>
            </button>
          )}

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
            {filteredServices.map((svc) => {
              const active = selectedService?.code === svc.code;
              return (
                <button
                  key={svc.code}
                  onClick={() => onSelectService(svc)}
                  className="w-full px-3 h-12 rounded-lg border flex items-center justify-between text-left transition-colors cursor-pointer hover:bg-[var(--card-hover)]"
                  style={{
                    backgroundColor: active ? "var(--card-hover)" : "var(--card-2)",
                    borderColor: active ? "var(--primary)" : "var(--border)",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-7 h-7 rounded-md border flex items-center justify-center font-mono text-xs shrink-0"
                      style={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        color: "var(--fg-2)",
                      }}
                    >
                      {svc.code.slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-sm truncate">{svc.name}</div>
                      <span className="text-xs" style={{ color: "var(--muted)" }}>
                        {svc.multi_sms ? "Multi OTP" : "Single OTP"}
                      </span>
                    </div>
                  </div>
                  <div className="font-mono font-medium text-sm shrink-0 num" style={{ color: "var(--green)" }}>
                    {formatMoney(svc.price, user.currency)}
                  </div>
                </button>
              );
            })}
            {filteredServices.length === 0 && (
              <div className="text-center py-8 text-sm" style={{ color: "var(--muted)" }}>
                No matching services found
              </div>
            )}
          </div>
        </div>

        {/* Right: Country Selection */}
        <div className="lg:col-span-7 risx-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-medium text-base">
                Country selection for {selectedService?.name || "service"}
              </h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Pick a country to assign a number or expand operator tiers
              </p>
            </div>
            <span
              className="px-2.5 h-7 rounded-md border text-xs font-mono inline-flex items-center num"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)", color: "var(--fg-2)" }}
            >
              {offers.length} countries
            </span>
          </div>

          {noticeText && (
            <div
              className="p-3 rounded-lg border flex items-start gap-2.5 text-xs"
              style={{
                backgroundColor: "var(--card-2)",
                borderColor: "var(--border-2)",
                color: "var(--fg-2)",
              }}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} style={{ color: "var(--primary)" }} />
              <span>{noticeText}</span>
            </div>
          )}

          {/* High Delivery Countries */}
          {highDeliveryOffers.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                Highest stock routes
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {highDeliveryOffers.map((o) => (
                  <button
                    key={o.country_code}
                    disabled={!selectedService || buyingKey !== null}
                    onClick={() =>
                      selectedService && handleBuy(selectedService.code, o.country_code)
                    }
                    className="risx-card-2 p-3 text-left hover:border-[var(--primary)] transition-colors cursor-pointer"
                  >
                    <div className="font-medium text-xs truncate">{o.country_name}</div>
                    <div className="text-xs mt-0.5 font-mono num" style={{ color: "var(--muted)" }}>
                      {o.qty >= 999 ? "999+ stock" : `${o.qty} stock`}
                    </div>
                    <div className="text-sm font-mono font-medium mt-1.5 num" style={{ color: "var(--green)" }}>
                      {formatMoney(o.price, user.currency)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search & Sort Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search
                className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
                style={{ color: "var(--muted)" }}
              />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Search countries"
                className="w-full pl-9 pr-3 h-9 rounded-lg border text-sm outline-none"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setSortBy("qty")}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: sortBy === "qty" ? "var(--primary)" : "var(--card-2)",
                  borderColor: sortBy === "qty" ? "var(--primary)" : "var(--border)",
                  color: sortBy === "qty" ? "#ffffff" : "var(--fg)",
                }}
              >
                Stock
              </button>
              <button
                onClick={() => setSortBy("price")}
                className="px-3 h-9 rounded-lg border text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: sortBy === "price" ? "var(--primary)" : "var(--card-2)",
                  borderColor: sortBy === "price" ? "var(--primary)" : "var(--border)",
                  color: sortBy === "price" ? "#ffffff" : "var(--fg)",
                }}
              >
                Price
              </button>
            </div>
          </div>

          {/* Scrollable Countries List */}
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
            {loadingOffers ? (
              <div className="py-12 text-center text-sm" style={{ color: "var(--muted)" }}>
                Loading country rates
              </div>
            ) : (
              filteredOffers.map((o) => {
                const isExpanded = expandedCountry === o.country_code;
                const provs = providersByCountry[o.country_code] || [];
                const chosenOp = selectedOperator[o.country_code] || "any";
                const isBuying =
                  buyingKey === `${selectedService?.code}:${o.country_code}:${chosenOp}` ||
                  buyingKey === `${selectedService?.code}:${o.country_code}:any`;

                return (
                  <div key={o.country_code} className="risx-card-2 overflow-hidden">
                    <div className="px-3 py-2.5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleCountryExpand(o.country_code)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <Globe className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{o.country_name}</div>
                          <div className="text-xs font-mono num" style={{ color: "var(--muted)" }}>
                            Code {o.country_code} · {o.qty} available
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-medium text-sm num" style={{ color: "var(--green)" }}>
                          {formatMoney(o.price, user.currency)}
                        </span>
                        <button
                          type="button"
                          disabled={!selectedService || isBuying}
                          onClick={() =>
                            selectedService && handleBuy(selectedService.code, o.country_code)
                          }
                          className="risx-btn-accent px-3 h-8 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          {isBuying ? "Buying" : "Buy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCountryExpand(o.country_code)}
                          className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer hover:bg-[var(--card)]"
                          style={{ borderColor: "var(--border)", backgroundColor: "var(--card)", color: "var(--fg-2)" }}
                          aria-label="Expand operators"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                            strokeWidth={1.5}
                          />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="px-3 pb-3 pt-2.5 border-t space-y-2.5"
                        style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                      >
                        <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                          Operator / provider options
                        </div>
                        {provs.length === 0 ? (
                          <div className="text-xs num" style={{ color: "var(--muted)" }}>
                            Default best-route operator selected ({formatMoney(o.price, user.currency)})
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            {provs.map((p, idx) => {
                              const opList = p.operator_ids?.length ? p.operator_ids : ["any"];
                              return opList.map((op) => (
                                <button
                                  key={`${idx}-${op}`}
                                  type="button"
                                  onClick={() =>
                                    setSelectedOperator((prev) => ({
                                      ...prev,
                                      [o.country_code]: op,
                                    }))
                                  }
                                  className="px-2.5 h-7 rounded-md border text-xs font-mono num cursor-pointer transition-colors"
                                  style={{
                                    backgroundColor:
                                      chosenOp === op ? "var(--primary)" : "var(--card-2)",
                                    borderColor:
                                      chosenOp === op ? "var(--primary)" : "var(--border)",
                                    color: chosenOp === op ? "#ffffff" : "var(--fg)",
                                  }}
                                >
                                  {op} · {formatMoney(p.price, user.currency)} ({p.qty})
                                </button>
                              ));
                            })}
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={!selectedService || isBuying}
                          onClick={() =>
                            selectedService &&
                            handleBuy(selectedService.code, o.country_code, chosenOp)
                          }
                          className="risx-btn-primary px-4 h-8 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          {isBuying ? "Purchasing" : `Buy with ${chosenOp}`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {!loadingOffers && filteredOffers.length === 0 && (
              <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
                No countries found for this filter
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tips + Support Links */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 risx-card p-5 space-y-3">
          <h3 className="font-medium text-sm">Delivery guidelines</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {TIPS.map((t) => (
              <div key={t.title} className="risx-card-2 p-3 space-y-1">
                <div className="text-xs font-medium">{t.title}</div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  {t.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-3">
          <Link
            href="/contact"
            className="risx-card p-4 flex items-center justify-between hover:bg-[var(--card-2)] transition-colors flex-1"
          >
            <div className="flex items-center gap-3">
              <HelpCircle className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <div>
                <div className="font-medium text-sm">Customer support</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  Telegram and email assistance
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          </Link>

          <Link
            href="/affiliate"
            className="risx-card p-4 flex items-center justify-between hover:bg-[var(--card-2)] transition-colors flex-1"
          >
            <div className="flex items-center gap-3">
              <Users className="w-4 h-4 shrink-0" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
              <div>
                <div className="font-medium text-sm">Referral rewards</div>
                <div className="text-xs num" style={{ color: "var(--muted)" }}>
                  {config.affiliatePercent}% bonus on referral deposits
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} style={{ color: "var(--muted)" }} />
          </Link>
        </div>
      </div>
    </div>
  );
}
