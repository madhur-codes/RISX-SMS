import { NextRequest, NextResponse } from "next/server";
import { fetchUpstreamServices } from "@/lib/sastasms";
import { getSystemConfig, parseServiceNotices } from "@/lib/config";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const refresh = sp.get("refresh") === "1";
  const q = (sp.get("q") || "").trim().toLowerCase();
  const limitParam = Number(sp.get("limit") || 0);

  const [servicesRes, cfg] = await Promise.all([
    fetchUpstreamServices(refresh),
    getSystemConfig(),
  ]);

  let services = servicesRes.services;
  if (q) {
    services = services.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }
  const totalCount = services.length;
  if (Number.isFinite(limitParam) && limitParam > 0) {
    services = services.slice(0, Math.min(limitParam, 500));
  }

  return NextResponse.json(
    {
      configured: servicesRes.configured,
      services,
      totalCount,
      serviceNotices: parseServiceNotices(cfg.serviceNoticesJson),
      error: servicesRes.error,
    },
    {
      headers: {
        "Cache-Control":
          refresh || servicesRes.error
            ? "private, no-store"
            : "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}
