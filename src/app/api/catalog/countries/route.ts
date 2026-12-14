import { NextRequest, NextResponse } from "next/server";
import { fetchServiceCountryOffers } from "@/lib/sastasms";

export async function GET(request: NextRequest) {
  const service = request.nextUrl.searchParams.get("service") || "tg";
  const refresh = request.nextUrl.searchParams.get("refresh") === "1";
  const res = await fetchServiceCountryOffers(service, refresh);

  return NextResponse.json(res, {
    headers: {
      "Cache-Control":
        refresh || res.error
          ? "private, no-store"
          : "public, s-maxage=30, stale-while-revalidate=120",
    },
  });
}
