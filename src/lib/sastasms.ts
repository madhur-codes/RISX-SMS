import { getSystemConfig } from "./config";
import { round2 } from "./currency";

export interface UpstreamService {
  code: string;
  name: string;
  price: number;
  currency: string;
  available: number;
  provider_id?: number;
  multi_sms?: boolean;
  expires_in?: number;
}

export interface UpstreamCountry {
  code: string;
  name: string;
  flag?: string;
}

export interface UpstreamProviderCountry {
  country_code: string;
  country_name: string;
  price: number;
  qty: number;
  operator_ids?: string[];
}

export interface UpstreamError {
  ok: false;
  code: string;
  message: string;
  waitSeconds?: number;
  raw?: unknown;
}

export interface UpstreamSuccess<T> {
  ok: true;
  data: T;
}

export type UpstreamResult<T> = UpstreamSuccess<T> | UpstreamError;

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  staleUntil: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
const CACHE_TTL_MS = 120_000;

function getCached<T>(key: string, allowStale = false): T | null {
  const hit = memoryCache.get(key);
  if (!hit) return null;
  const now = Date.now();
  if (now <= hit.expiresAt) {
    return hit.data as T;
  }
  if (allowStale && now <= hit.staleUntil) {
    return hit.data as T;
  }
  if (now > hit.staleUntil) {
    memoryCache.delete(key);
  }
  return null;
}

function setCached<T>(
  key: string,
  data: T,
  ttlMs = CACHE_TTL_MS,
  staleMs = ttlMs * 5
): void {
  const now = Date.now();
  memoryCache.set(key, {
    data,
    expiresAt: now + ttlMs,
    staleUntil: now + Math.max(ttlMs, staleMs),
  });
}

function coalesce<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) return existing as Promise<T>;
  const promise = loader().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

export function clearUpstreamCache(): void {
  memoryCache.clear();
  inFlightRequests.clear();
}

export function isHiddenService(serviceCode: string, serviceName?: string): boolean {
  const code = (serviceCode || "").trim().toLowerCase();
  const name = (serviceName || "").trim().toLowerCase();
  if (code === "wa") return false;
  return (
    code === "bye" ||
    code.startsWith("wa_") ||
    code.includes("whatsapp") ||
    name.includes("whatsapp")
  );
}

export function shouldApplyMarkup(serviceCode: string, serviceName?: string): boolean {
  const code = (serviceCode || "").trim().toLowerCase();
  const name = (serviceName || "").trim().toLowerCase();
  if (
    code === "tg" ||
    code === "wa" ||
    code === "bye" ||
    code.startsWith("tg_") ||
    code.startsWith("wa_") ||
    code.includes("telegram") ||
    code.includes("whatsapp")
  ) {
    return true;
  }
  return name.includes("telegram") || name.includes("whatsapp");
}

export function applyMarkup(
  upstreamPriceInr: number,
  markupPercent: number,
  minMarkupInr: number = 0,
  serviceCode?: string,
  serviceName?: string
): number {
  const base = Number(upstreamPriceInr) || 0;
  if (serviceCode !== undefined && !shouldApplyMarkup(serviceCode, serviceName)) {
    return round2(base);
  }
  const pctAdded = base * (Math.max(0, markupPercent) / 100);
  const added = Math.max(pctAdded, Math.max(0, minMarkupInr));
  return round2(base + added);
}

export const POPULAR_SERVICE_CODES = [
  "wa",
  "tg",
  "ig",
  "go",
  "fb",
  "tw",
  "ds",
  "fu",
  "am",
  "mm",
  "nf",
  "ot",
  "vi",
  "oi",
  "tk",
  "lf",
  "ki",
  "pf",
  "ub",
  "ol",
  "xt",
  "ge",
  "ka",
] as const;

const POPULAR_RANK = new Map<string, number>(
  POPULAR_SERVICE_CODES.map((code, idx) => [code, idx])
);

export function sortServicesWithPopularFirst(list: UpstreamService[]): UpstreamService[] {
  return [...list].sort((a, b) => {
    const rankA = POPULAR_RANK.get(a.code.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const rankB = POPULAR_RANK.get(b.code.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) return rankA - rankB;
    return 0;
  });
}

// Curated fallback catalog shown only when SASTASMS_API_KEY is not configured yet
export const FALLBACK_SERVICES: UpstreamService[] = [
  { code: "tg", name: "Telegram", price: 12.99, currency: "INR", available: 999, multi_sms: true, expires_in: 1200 },
  { code: "wa", name: "Whatsapp", price: 36.04, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "ig", name: "Instagram + Threads", price: 7.21, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "go", name: "Google / YouTube / Gmail", price: 9.5, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "fb", name: "Facebook", price: 8.4, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "tw", name: "X (Twitter)", price: 11.2, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "ds", name: "Discord", price: 9.8, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "oi", name: "Tinder", price: 14.5, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "am", name: "Amazon", price: 10.9, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "mm", name: "Microsoft", price: 8.9, currency: "INR", available: 999, multi_sms: false, expires_in: 1200 },
  { code: "vi", name: "Viber", price: 15.0, currency: "INR", available: 999, multi_sms: true, expires_in: 1200 },
  { code: "ot", name: "Any Other", price: 13.99, currency: "INR", available: 999, multi_sms: true, expires_in: 1200 },
];

export const FALLBACK_COUNTRIES: Record<string, UpstreamCountry> = {
  "22": { code: "22", name: "India", flag: "🇮🇳" },
  "6": { code: "6", name: "Indonesia", flag: "🇮🇩" },
  "187": { code: "187", name: "United States", flag: "🇺🇸" },
  "16": { code: "16", name: "United Kingdom", flag: "🇬🇧" },
  "10": { code: "10", name: "Vietnam", flag: "🇻🇳" },
  "52": { code: "52", name: "Thailand", flag: "🇹🇭" },
  "4": { code: "4", name: "Philippines", flag: "🇵🇭" },
  "7": { code: "7", name: "Malaysia", flag: "🇲🇾" },
  "36": { code: "36", name: "Canada", flag: "🇨🇦" },
  "43": { code: "43", name: "Germany", flag: "🇩🇪" },
  "78": { code: "78", name: "France", flag: "🇫🇷" },
  "73": { code: "73", name: "Brazil", flag: "🇧🇷" },
};

async function callUpstreamJson<T>(
  action: string,
  params: Record<string, string | number | undefined> = {},
  options: { overrideApiKey?: string; overrideApiUrl?: string } = {}
): Promise<UpstreamResult<T>> {
  const cfg = await getSystemConfig();
  const apiKey = options.overrideApiKey ?? cfg.effectiveUpstreamApiKey;
  const apiUrl = options.overrideApiUrl ?? cfg.upstreamApiUrl;

  if (!apiKey) {
    return {
      ok: false,
      code: "UPSTREAM_NOT_CONFIGURED",
      message: "SastaSMS upstream API key is not configured. Set it in Admin → Upstream API or .env.",
    };
  }

  const url = new URL(apiUrl);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("action", action);
  url.searchParams.set("format", "json");

  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") {
      url.searchParams.set(k, String(v));
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url.toString(), {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      parsed = null;
    }

    if (!parsed) {
      const trimmed = text.trim();
      if (trimmed.startsWith("ACCESS_") || trimmed.startsWith("STATUS_") || trimmed.startsWith("REGET_")) {
        return { ok: true, data: { rawText: trimmed } as unknown as T };
      }
      return {
        ok: false,
        code: trimmed.split(":")[0] || "UPSTREAM_ERROR",
        message: trimmed || `HTTP ${res.status}`,
      };
    }

    if (
      parsed.status === "ERROR" ||
      parsed.error ||
      (typeof parsed.status === "string" &&
        [
          "BAD_KEY",
          "KEY_INACTIVE",
          "ACCOUNT_BANNED",
          "NO_BALANCE",
          "NO_NUMBERS",
          "MAX_PRICE_EXCEEDED",
          "NO_ACTIVATION",
          "ALREADY_FINISHED",
          "BAD_STATUS",
          "EARLY_CANCEL_DENIED",
          "WINDOW_EXPIRED",
          "BAD_STATE",
          "ALREADY_WAITING_NEXT",
          "BAD_ACTION",
          "MISSING_PARAMS",
          "RATE_LIMIT",
          "RATE_LIMIT_IP",
          "CANCEL_FAILED",
          "RETRY_FAILED",
          "SERVER_ERROR",
          "OPERATION_NOT_AVAILABLE",
        ].includes(parsed.status))
    ) {
      const code = String(parsed.error || parsed.status || "UPSTREAM_ERROR");
      const message = String(parsed.message || parsed.detail || code);
      const waitSeconds =
        typeof parsed.wait_seconds === "number" ? parsed.wait_seconds : undefined;
      return { ok: false, code, message, waitSeconds, raw: parsed };
    }

    return { ok: true, data: parsed as unknown as T };
  } catch (err) {
    return {
      ok: false,
      code: "UPSTREAM_UNREACHABLE",
      message: err instanceof Error ? err.message : "Failed to reach SastaSMS API",
    };
  }
}

export async function fetchUpstreamBalance(overrideKey?: string, overrideUrl?: string) {
  return callUpstreamJson<{ status: string; balance: number; currency: string }>(
    "getBalance",
    {},
    { overrideApiKey: overrideKey, overrideApiUrl: overrideUrl }
  );
}

export async function fetchUpstreamServices(forceRefresh = false): Promise<{
  configured: boolean;
  services: UpstreamService[];
  error?: string;
}> {
  const cfg = await getSystemConfig();
  if (!cfg.effectiveUpstreamApiKey) {
    return {
      configured: false,
      services: FALLBACK_SERVICES.map((s) => ({
        ...s,
        price: applyMarkup(s.price, cfg.markupPercent, cfg.minMarkupInr, s.code, s.name),
      })),
    };
  }

  const cacheKey = `services:popular-v4:${cfg.markupPercent}:${cfg.minMarkupInr}`;
  if (!forceRefresh) {
    const cached = getCached<UpstreamService[]>(cacheKey);
    if (cached) return { configured: true, services: cached };
  }

  return coalesce(`inflight:${cacheKey}:${forceRefresh ? "1" : "0"}`, async () => {
    const res = await callUpstreamJson<{
      status: string;
      total: number;
      services: Record<string, UpstreamService>;
    }>("getServicesList");

    if (!res.ok) {
      const stale = getCached<UpstreamService[]>(cacheKey, true);
      if (stale) {
        return { configured: true, services: stale };
      }
      return {
        configured: true,
        services: FALLBACK_SERVICES.map((s) => ({
          ...s,
          price: applyMarkup(s.price, cfg.markupPercent, cfg.minMarkupInr, s.code, s.name),
        })),
        error: res.message,
      };
    }

    const list = sortServicesWithPopularFirst(
      Object.values(res.data.services || {})
        .filter((svc) => !isHiddenService(svc.code, svc.name))
        .map((svc) => ({
          ...svc,
          price: applyMarkup(svc.price, cfg.markupPercent, cfg.minMarkupInr, svc.code, svc.name),
        }))
    );

    setCached(cacheKey, list, 120_000, 600_000);
    return { configured: true, services: list };
  });
}

export async function fetchUpstreamCountries(service?: string, forceRefresh = false): Promise<{
  configured: boolean;
  countries: Record<string, UpstreamCountry>;
  error?: string;
}> {
  const cfg = await getSystemConfig();
  if (!cfg.effectiveUpstreamApiKey) {
    return { configured: false, countries: FALLBACK_COUNTRIES };
  }

  const cacheKey = `countries:${service || "all"}`;
  if (!forceRefresh) {
    const cached = getCached<Record<string, UpstreamCountry>>(cacheKey);
    if (cached) return { configured: true, countries: cached };
  }

  return coalesce(`inflight:${cacheKey}:${forceRefresh ? "1" : "0"}`, async () => {
    const res = await callUpstreamJson<{
      status: string;
      countries: Record<string, UpstreamCountry>;
    }>("getCountries", service ? { service } : {});

    if (!res.ok) {
      const stale = getCached<Record<string, UpstreamCountry>>(cacheKey, true);
      if (stale) return { configured: true, countries: stale };
      return { configured: true, countries: FALLBACK_COUNTRIES, error: res.message };
    }

    const filtered: Record<string, UpstreamCountry> = {};
    for (const [code, c] of Object.entries(res.data.countries || {})) {
      if (code === "999999" || c.name === "ANY_COUNTRY") continue;
      filtered[code] = c;
    }

    setCached(cacheKey, filtered, 300_000, 1_800_000);
    return { configured: true, countries: filtered };
  });
}

export async function fetchServiceCountryOffers(service: string, forceRefresh = false): Promise<{
  configured: boolean;
  offers: Array<{
    country_code: string;
    country_name: string;
    flag?: string;
    price: number;
    upstream_price: number;
    qty: number;
  }>;
  error?: string;
}> {
  const cfg = await getSystemConfig();
  if (isHiddenService(service)) {
    return { configured: Boolean(cfg.effectiveUpstreamApiKey), offers: [], error: "Service disabled" };
  }
  if (!cfg.effectiveUpstreamApiKey) {
    const baseSvc = FALLBACK_SERVICES.find((s) => s.code === service) ?? FALLBACK_SERVICES[0];
    const offers = Object.values(FALLBACK_COUNTRIES).map((c, idx) => {
      const upstream = round2(baseSvc.price * (1 + (idx % 5) * 0.12));
      return {
        country_code: c.code,
        country_name: c.name,
        flag: c.flag,
        upstream_price: upstream,
        price: applyMarkup(upstream, cfg.markupPercent, cfg.minMarkupInr, service, baseSvc.name),
        qty: (12 - idx) * 45 + 150,
      };
    });
    return { configured: false, offers };
  }

  const cacheKey = `offers:wa-tg-v2:${service}:${cfg.markupPercent}:${cfg.minMarkupInr}`;
  if (!forceRefresh) {
    const cached = getCached<
      Array<{
        country_code: string;
        country_name: string;
        flag?: string;
        price: number;
        upstream_price: number;
        qty: number;
      }>
    >(cacheKey);
    if (cached) return { configured: true, offers: cached };
  }

  return coalesce(`inflight:${cacheKey}:${forceRefresh ? "1" : "0"}`, async () => {
    const [pricesRes, countriesRes, servicesRes] = await Promise.all([
      callUpstreamJson<{
        status: string;
        data: Record<string, Record<string, { cost: number; count: number }>>;
      }>("getPrices", { service }),
      fetchUpstreamCountries(service, forceRefresh),
      fetchUpstreamServices(false),
    ]);

    if (!pricesRes.ok) {
      const stale = getCached<
        Array<{
          country_code: string;
          country_name: string;
          flag?: string;
          price: number;
          upstream_price: number;
          qty: number;
        }>
      >(cacheKey, true);
      if (stale) return { configured: true, offers: stale };
      return { configured: true, offers: [], error: pricesRes.message };
    }

    const svcName = servicesRes.services.find((s) => s.code === service)?.name;
    const offers: Array<{
      country_code: string;
      country_name: string;
      flag?: string;
      price: number;
      upstream_price: number;
      qty: number;
    }> = [];

    for (const [countryCode, servicesMap] of Object.entries(pricesRes.data.data || {})) {
      if (countryCode === "*" || countryCode === "999999") continue;
      const entry = servicesMap[service];
      if (!entry) continue;
      const countryMeta = countriesRes.countries[countryCode];
      const upstream = Number(entry.cost) || 0;
      offers.push({
        country_code: countryCode,
        country_name: countryMeta?.name || `Country #${countryCode}`,
        flag: countryMeta?.flag,
        upstream_price: upstream,
        price: applyMarkup(upstream, cfg.markupPercent, cfg.minMarkupInr, service, svcName),
        qty: Number(entry.count) ?? 0,
      });
    }

    offers.sort((a, b) => a.price - b.price);
    setCached(cacheKey, offers, 45_000, 300_000);
    return { configured: true, offers };
  });
}

export async function fetchUpstreamProviders(service: string, country: string) {
  const cfg = await getSystemConfig();
  if (isHiddenService(service)) {
    return {
      ok: false as const,
      configured: Boolean(cfg.effectiveUpstreamApiKey),
      error: "Service disabled",
      code: "OPERATION_NOT_AVAILABLE",
    };
  }
  if (!cfg.effectiveUpstreamApiKey) {
    const baseSvc = FALLBACK_SERVICES.find((s) => s.code === service) ?? FALLBACK_SERVICES[0];
    const countryName = FALLBACK_COUNTRIES[country]?.name || `Country #${country}`;
    return {
      ok: true as const,
      configured: false,
      providers: [
        {
          country_code: country,
          country_name: countryName,
          upstream_price: baseSvc.price,
          price: applyMarkup(baseSvc.price, cfg.markupPercent, cfg.minMarkupInr, service, baseSvc.name),
          qty: 999,
          operator_ids: ["any", "provider_1", "provider_2"],
        },
      ],
    };
  }

  const cacheKey = `providers:${service}:${country}:${cfg.markupPercent}:${cfg.minMarkupInr}`;
  const cached = getCached<{
    ok: true;
    configured: true;
    providers: Array<UpstreamProviderCountry & { upstream_price: number }>;
  }>(cacheKey);
  if (cached) return cached;

  return coalesce(`inflight:${cacheKey}`, async () => {
    const [res, servicesRes] = await Promise.all([
      callUpstreamJson<{
        status: string;
        countries: UpstreamProviderCountry[];
      }>("getProviders", { service, country }),
      fetchUpstreamServices(false),
    ]);

    if (!res.ok) {
      return { ok: false as const, configured: true, error: res.message, code: res.code };
    }

    const svcName = servicesRes.services.find((s) => s.code === service)?.name;
    const providers = (res.data.countries || []).map((p) => ({
      ...p,
      upstream_price: p.price,
      price: applyMarkup(p.price, cfg.markupPercent, cfg.minMarkupInr, service, svcName),
    }));

    const result = { ok: true as const, configured: true as const, providers };
    setCached(cacheKey, result, 30_000, 120_000);
    return result;
  });
}

export async function upstreamGetNumber(params: {
  service: string;
  country?: string;
  maxPrice?: number;
  operator?: string;
  exceptProviders?: string;
}) {
  return callUpstreamJson<{
    status: string;
    order_id: string | number;
    activation_id: string | number;
    number?: string;
    phone_number?: string;
    service?: string;
    service_code?: string;
    country?: string;
    country_code?: string | number;
    price: number;
    currency: string;
    provider_id?: number;
    multi_sms?: boolean;
    expires_in?: number;
    cancel_lock?: number;
    created_at_ts?: number;
    note?: string;
  }>("getNumber", params);
}

export async function upstreamGetStatusV2(activationId: string) {
  return callUpstreamJson<{
    status: "pending" | "waiting_next" | "completed" | "cancelled" | "expired";
    code: string | null;
    text: string | null;
    sms: { code: string; text: string } | null;
    all_codes?: string[];
    all_sms?: Array<{ code: string; text: string; time?: string }>;
    number?: string;
    activation_id?: string | number;
    order_id?: string | number;
    price?: number;
    provider_id?: number;
    can_get_next?: boolean;
  }>("getStatusV2", { id: activationId });
}

export async function upstreamSetStatus(activationId: string, status: number | string) {
  return callUpstreamJson<Record<string, unknown>>("setStatus", {
    id: activationId,
    status,
  });
}

export async function upstreamRegetNumber(activationId: string) {
  return callUpstreamJson<{
    status: string;
    new_order_id?: string | number;
    new_activation_id: string | number;
    number: string;
    price: number;
    currency?: string;
    expires_in?: number;
  }>("regetNumber", { id: activationId });
}
