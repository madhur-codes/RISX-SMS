import { NextRequest, NextResponse } from "next/server";
import { fetchUpstreamServices } from "@/lib/sastasms";
import { getSystemConfig, parseServiceNotices } from "@/lib/config";

export async function GET(request: NextRequest) {
  const refresh = request.nextUrl.searchParams.get("refresh") === "1";
  const [servicesRes, cfg] = await Promise.all([
    fetchUpstreamServices(refresh),
    getSystemConfig(),
  ]);

  return NextResponse.json(
    {
      configured: servicesRes.configured,
      services: servicesRes.services,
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
