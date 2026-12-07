"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Copy,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  AlertTriangle,
  Info,
  XCircle,
  CheckCircle2,
  RotateCcw,
  Clock,
  HelpCircle,
  Bell,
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

const PROMO_SLIDES = [
  {
    title: "Multi-OTP & High Delivery Routes",
    sub: "Fastest routing on Telegram, WhatsApp, Instagram & Google with automatic refunds.",
    badge: "HOT ROUTES",
  },
  {
    title: "Developer REST API & Webhooks",
    sub: "Compatible with /stubs/handler_api.php — drop-in integration for bots & apps.",
    badge: "50 REQ/SEC",
  },
  {
    title: "Earn 5% Lifetime Affiliate Commission",
    sub: "Share your referral link and receive instant wallet payouts on every completed order.",
    badge: "AFFILIATE",
  },
];

const TIPS = [
  { title: "Enter OTP Fast", desc: "Type the virtual number quickly before provider timeout." },
  { title: "1× One-Time Use", desc: "Single-OTP numbers expire after delivering your first code." },
  { title: "Give It Time", desc: "Most OTPs arrive in 5–30s; wait at least 60s before cancelling." },
  { title: "Copy Full Number", desc: "Include the country dialing code when pasting into apps." },
  { title: "No Code? Retry", desc: "Cancel after lock window for instant full wallet refund." },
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
  const [slideIdx, setSlideIdx] = useState(0);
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
      showToast(`Number acquired: ${data.order.phoneNumber}`, "success");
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
          ? "Order cancelled & refunded"
          : status === 3
          ? "Waiting for next SMS..."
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
      showToast(`Re-acquired number: ${data.order.phoneNumber}`, "success");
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
            backgroundColor: "color-mix(in srgb, var(--yellow) 12%, var(--card))",
            borderColor: "color-mix(in srgb, var(--yellow) 50%, transparent)",
          }}
        >
          <div className="flex items-start gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: "var(--yellow)" }} />
            <div>
              <div className="font-bold">Upstream SastaSMS API Key Not Configured</div>
              <div className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                Showing preview catalog with your markup. Add your SastaSMS API key in{" "}
                <code className="px-1 py-0.5 rounded bg-black/20">.env</code> or the Admin Panel to
                enable live number purchases.
              </div>
            </div>
          </div>
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="risx-btn-primary px-4 py-2 rounded-lg text-xs font-bold shrink-0 text-center"
            >
              Configure in Admin →
            </Link>
          )}
        </div>
      )}

      {/* Promo Carousel + 2 Side Cards */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 risx-banner rounded-2xl p-6 text-white relative flex flex-col justify-between min-h-[156px]">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/20 tracking-wider">
              {PROMO_SLIDES[slideIdx].badge}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() =>
                  setSlideIdx((i) => (i - 1 + PROMO_SLIDES.length) % PROMO_SLIDES.length)
                }
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setSlideIdx((i) => (i + 1) % PROMO_SLIDES.length)}
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="space-y-1 pt-3">
            <h2 className="text-xl sm:text-2xl font-black">{PROMO_SLIDES[slideIdx].title}</h2>
            <p className="text-sm text-white/85">{PROMO_SLIDES[slideIdx].sub}</p>
          </div>
          <div className="flex gap-1.5 pt-3">
            {PROMO_SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlideIdx(i)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === slideIdx ? "w-6 bg-white" : "w-2 bg-white/40"
                }`}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <Link
            href="/contact"
            className="risx-card p-4 flex items-center justify-between hover:border-purple-400/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--secondary) 16%, transparent)",
                  color: "var(--secondary)",
                }}
              >
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">Need Help?</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  Contact Support 24/7
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" style={{ color: "var(--muted)" }} />
          </Link>

          <Link
            href="/affiliate"
            className="risx-card p-4 flex items-center justify-between hover:border-purple-400/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{
                  backgroundColor: "color-mix(in srgb, var(--primary) 16%, transparent)",
                  color: "var(--primary)",
                }}
              >
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm">Updates & Deals</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>
                  Earn {config.affiliatePercent}% referral rewards
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4" style={{ color: "var(--muted)" }} />
          </Link>
        </div>
      </div>

      {/* Main Split: Service Selection + Country Selection */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left: Service Selection */}
        <div className="lg:col-span-5 risx-card p-5 space-y-4 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-base">Service Selection</h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Choose the app or website to verify
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAllServices((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
              >
                All services ({services.length})
              </button>
              <button
                onClick={onRefreshCatalog}
                disabled={loadingCatalog}
                className="p-1.5 rounded-lg border cursor-pointer"
                style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
                title="Refresh services"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingCatalog ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          <div className="flex gap-1.5 p-1 rounded-xl" style={{ backgroundColor: "var(--card-2)" }}>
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
                className="flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer"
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
              style={{ color: "var(--muted)" }}
            />
            <input
              type="text"
              value={serviceSearch}
              onChange={(e) => setServiceSearch(e.target.value)}
              placeholder="Search services..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm outline-none"
              style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
            />
          </div>

          {telegramPinned && !serviceSearch && (
            <button
              onClick={() => onSelectService(telegramPinned)}
              className="w-full p-3 rounded-xl border flex items-center justify-between text-left transition-all cursor-pointer"
              style={{
                backgroundColor:
                  selectedService?.code === telegramPinned.code
                    ? "color-mix(in srgb, var(--primary) 16%, var(--card-2))"
                    : "var(--card-2)",
                borderColor:
                  selectedService?.code === telegramPinned.code
                    ? "var(--primary)"
                    : "var(--border)",
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs uppercase text-white"
                  style={{ background: "var(--gradient-btn)" }}
                >
                  {telegramPinned.code.slice(0, 2)}
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-sm">{telegramPinned.name}</span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded font-bold"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--yellow) 18%, transparent)",
                        color: "var(--yellow)",
                      }}
                    >
                      Popular
                    </span>
                  </div>
                  <span className="text-[10px] font-bold" style={{ color: "var(--secondary)" }}>
                    {telegramPinned.multi_sms ? "MULTI OTP" : "SINGLE OTP"}
                  </span>
                </div>
              </div>
              <div className="font-extrabold text-sm" style={{ color: "var(--green)" }}>
                {formatMoney(telegramPinned.price, user.currency)}
              </div>
            </button>
          )}

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredServices.map((svc) => {
              const active = selectedService?.code === svc.code;
              return (
                <button
                  key={svc.code}
                  onClick={() => onSelectService(svc)}
                  className="w-full p-3 rounded-xl border flex items-center justify-between text-left transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? "color-mix(in srgb, var(--primary) 14%, var(--card-2))"
                      : "var(--card-2)",
                    borderColor: active ? "var(--primary)" : "var(--border)",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0"
                      style={{
                        backgroundColor: "var(--card)",
                        border: "1px solid var(--border)",
                        color: "var(--primary)",
                      }}
                    >
                      {svc.code.slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{svc.name}</div>
                      <span
                        className="text-[10px] font-bold"
                        style={{ color: svc.multi_sms ? "var(--secondary)" : "var(--muted)" }}
                      >
                        {svc.multi_sms ? "MULTI OTP" : "SINGLE OTP"}
                      </span>
                    </div>
                  </div>
                  <div className="font-bold text-sm shrink-0" style={{ color: "var(--green)" }}>
                    {formatMoney(svc.price, user.currency)}
                  </div>
                </button>
              );
            })}
            {filteredServices.length === 0 && (
              <div className="text-center py-8 text-sm" style={{ color: "var(--muted)" }}>
                No matching services found.
              </div>
            )}
          </div>
        </div>

        {/* Right: Country Selection */}
        <div className="lg:col-span-7 risx-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-base">
                Country selection for {selectedService?.name || "Service"}
              </h2>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Select a country and click Buy or expand for operator options
              </p>
            </div>
            <span
              className="px-2.5 py-1 rounded-lg border text-xs font-semibold"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--card-2)" }}
            >
              {offers.length} countries
            </span>
          </div>

          {noticeText && (
            <div
              className="p-3 rounded-xl border flex items-start gap-2.5 text-xs"
              style={{
                backgroundColor: "color-mix(in srgb, var(--secondary) 10%, var(--card-2))",
                borderColor: "color-mix(in srgb, var(--secondary) 35%, transparent)",
              }}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--secondary)" }} />
              <span>{noticeText}</span>
            </div>
          )}

          {/* High Delivery Countries */}
          {highDeliveryOffers.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                Countries with a high % delivery
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {highDeliveryOffers.map((o) => (
                  <button
                    key={o.country_code}
                    disabled={!selectedService || buyingKey !== null}
                    onClick={() =>
                      selectedService && handleBuy(selectedService.code, o.country_code)
                    }
                    className="risx-card-2 p-3 text-left hover:border-purple-400/60 transition-all cursor-pointer"
                  >
                    <div className="font-bold text-xs truncate">
                      {o.flag ? `${o.flag} ` : ""}
                      {o.country_name}
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: "var(--muted)" }}>
                      {o.qty >= 999 ? "999+ avail" : `${o.qty} avail`}
                    </div>
                    <div className="text-sm font-extrabold mt-1" style={{ color: "var(--green)" }}>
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
                style={{ color: "var(--muted)" }}
              />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder="Search by country..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm outline-none"
                style={{ backgroundColor: "var(--card-2)", borderColor: "var(--border)", color: "var(--fg)" }}
              />
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setSortBy("qty")}
                className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: sortBy === "qty" ? "var(--primary)" : "var(--card-2)",
                  borderColor: sortBy === "qty" ? "var(--primary)" : "var(--border)",
                  color: sortBy === "qty" ? "#fff" : "var(--fg)",
                }}
              >
                Qty
              </button>
              <button
                onClick={() => setSortBy("price")}
                className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: sortBy === "price" ? "var(--primary)" : "var(--card-2)",
                  borderColor: sortBy === "price" ? "var(--primary)" : "var(--border)",
                  color: sortBy === "price" ? "#fff" : "var(--fg)",
                }}
              >
                Price
              </button>
            </div>
          </div>

          {/* Scrollable Countries List */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {loadingOffers ? (
              <div className="py-12 text-center text-sm" style={{ color: "var(--muted)" }}>
                Loading country rates...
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
                    <div className="p-3 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => toggleCountryExpand(o.country_code)}
                        className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span className="text-lg">{o.flag || "🌐"}</span>
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate">{o.country_name}</div>
                          <div className="text-xs" style={{ color: "var(--muted)" }}>
                            qty: {o.qty}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-sm" style={{ color: "var(--green)" }}>
                          {formatMoney(o.price, user.currency)}
                        </span>
                        <button
                          type="button"
                          disabled={!selectedService || isBuying}
                          onClick={() =>
                            selectedService && handleBuy(selectedService.code, o.country_code)
                          }
                          className="risx-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          {isBuying ? "..." : "Buy"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCountryExpand(o.country_code)}
                          className="p-1.5 rounded-lg border cursor-pointer"
                          style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                          aria-label="Expand operators"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div
                        className="px-3 pb-3 pt-2 border-t space-y-2.5"
                        style={{ borderColor: "var(--border)", backgroundColor: "var(--card)" }}
                      >
                        <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
                          Operator / Provider Options
                        </div>
                        {provs.length === 0 ? (
                          <div className="text-xs" style={{ color: "var(--muted)" }}>
                            Default best-route operator selected ({formatMoney(o.price, user.currency)}).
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
                                  className="px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      chosenOp === op ? "var(--primary)" : "var(--card-2)",
                                    borderColor:
                                      chosenOp === op ? "var(--primary)" : "var(--border)",
                                    color: chosenOp === op ? "#fff" : "var(--fg)",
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
                          className="risx-btn-primary px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                        >
                          {isBuying ? "Purchasing..." : `Buy with ${chosenOp}`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {!loadingOffers && filteredOffers.length === 0 && (
              <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
                No countries found for this filter.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tips Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {TIPS.map((t) => (
          <div key={t.title} className="risx-card p-3.5 space-y-1">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--primary)" }} />
              {t.title}
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: "var(--muted)" }}>
              {t.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Active Orders */}
      <div className="risx-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base">Active Orders ({activeOrders.length})</h3>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Auto-syncs every 5 seconds for incoming OTP codes
            </p>
          </div>
          <button
            onClick={onViewAllOrders}
            className="text-xs font-bold hover:underline cursor-pointer"
            style={{ color: "var(--primary)" }}
          >
            View All →
          </button>
        </div>

        {activeOrders.length === 0 ? (
          <div className="risx-card-2 p-8 text-center space-y-1">
            <ShoppingBag className="w-7 h-7 mx-auto opacity-50" />
            <div className="text-sm font-bold">No active orders</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Purchase a number above to see it here and receive OTPs in real time.
            </div>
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
                      <div className="font-bold text-sm">
                        {ord.serviceName} · {ord.countryName}
                      </div>
                      <div className="text-xs" style={{ color: "var(--muted)" }}>
                        Order #{ord.id} · {formatMoney(ord.sellPrice, user.currency)}
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--secondary) 16%, transparent)",
                        color: "var(--secondary)",
                      }}
                    >
                      <Clock className="w-3 h-3" />
                      {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg" style={{ backgroundColor: "var(--card)" }}>
                    <code className="font-mono font-bold text-base">
                      {ord.phoneNumber || "Assigning..."}
                    </code>
                    {ord.phoneNumber && (
                      <button
                        onClick={async () => {
                          await navigator.clipboard.writeText(ord.phoneNumber || "");
                          showToast("Number copied", "success");
                        }}
                        className="px-2.5 py-1 rounded border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: "var(--border)" }}
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    )}
                  </div>

                  {ord.otpCode ? (
                    <div
                      className="p-3 rounded-lg border flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: "color-mix(in srgb, var(--green) 12%, var(--card))",
                        borderColor: "var(--green)",
                      }}
                    >
                      <div>
                        <div className="text-[11px] font-semibold" style={{ color: "var(--green)" }}>
                          OTP RECEIVED
                        </div>
                        <div className="text-xl font-mono font-black tracking-widest">
                          {ord.otpCode}
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          await navigator.clipboard.writeText(ord.otpCode || "");
                          showToast("OTP copied", "success");
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 cursor-pointer"
                      >
                        Copy Code
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs italic" style={{ color: "var(--muted)" }}>
                      Waiting for SMS OTP...
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {!ord.otpCode && (
                      <button
                        disabled={actingOrderId === ord.id}
                        onClick={() => handleOrderAction(ord.id, -1)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        style={{
                          borderColor: "var(--red)",
                          color: "var(--red)",
                        }}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        {lockLeft > 0 ? `Cancel (${lockLeft}s)` : "Cancel & Refund"}
                      </button>
                    )}
                    {ord.multiSms && ord.otpCode && (
                      <>
                        <button
                          disabled={actingOrderId === ord.id}
                          onClick={() => handleOrderAction(ord.id, 3)}
                          className="px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          style={{ borderColor: "var(--secondary)", color: "var(--secondary)" }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Next SMS
                        </button>
                        <button
                          disabled={actingOrderId === ord.id}
                          onClick={() => handleReget(ord.id)}
                          className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
                          style={{ borderColor: "var(--border)" }}
                        >
                          Re-get
                        </button>
                      </>
                    )}
                    {ord.otpCode && (
                      <button
                        disabled={actingOrderId === ord.id}
                        onClick={() => handleOrderAction(ord.id, 6)}
                        className="px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        style={{ borderColor: "var(--green)", color: "var(--green)" }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Customer Favorites */}
      <div className="risx-card p-5 space-y-3">
        <h3 className="font-extrabold text-base">Customer Favorites</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {services.slice(0, 4).map((fav) => (
            <button
              key={fav.code}
              onClick={() => onSelectService(fav)}
              className="risx-card-2 p-3.5 text-left hover:border-purple-400/50 transition-colors cursor-pointer"
            >
              <div className="font-bold text-sm truncate">{fav.name}</div>
              <div className="text-sm font-extrabold mt-1" style={{ color: "var(--green)" }}>
                {formatMoney(fav.price, user.currency)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* How to Use Guide */}
      <div className="risx-card p-5 space-y-4">
        <h3 className="font-extrabold text-base">How to Use RISX-SMS</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { n: "1", t: "Pick Service", d: "Search & select the platform you need to verify." },
            { n: "2", t: "Pick Country", d: "Choose a country with strong stock or expand operators." },
            { n: "3", t: "Paste Number", d: "Copy the assigned virtual number into your target app." },
            { n: "4", t: "Get OTP", d: "Code appears in Active Orders & triggers your webhook." },
          ].map((step) => (
            <div key={step.n} className="risx-card-2 p-3.5 space-y-1">
              <div className="text-xs font-black" style={{ color: "var(--primary)" }}>
                STEP {step.n}
              </div>
              <div className="font-bold text-sm">{step.t}</div>
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                {step.d}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
