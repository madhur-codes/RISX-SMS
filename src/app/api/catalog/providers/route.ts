import { NextRequest, NextResponse } from "next/server";
import { fetchUpstreamProviders } from "@/lib/sastasms";

export async function GET(request: NextRequest) {
  const service = request.nextUrl.searchParams.get("service");
  const country = request.nextUrl.searchParams.get("country");

  if (!service || !country) {
    return NextResponse.json(
      { error: "service and country parameters are required" },
      { status: 400 }
    );
  }

  const res = await fetchUpstreamProviders(service, country);
  if (!res.ok) {
    return NextResponse.json({ error: res.error, code: res.code }, { status: 400 });
  }
  return NextResponse.json(res);
}
