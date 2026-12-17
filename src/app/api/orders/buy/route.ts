import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { buyNumberForUser } from "@/lib/orders";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const service = String(body.service || "").trim();
    const country = body.country ? String(body.country).trim() : undefined;
    const maxPrice = body.maxPrice ? Number(body.maxPrice) : undefined;
    const operator = body.operator ? String(body.operator).trim() : undefined;
    const exceptProviders = body.exceptProviders
      ? String(body.exceptProviders).trim()
      : undefined;

    if (!service) {
      return NextResponse.json({ error: "Service code is required" }, { status: 400 });
    }

    const result = await buyNumberForUser({
      userId: user.id,
      service,
      country,
      maxPrice,
      operator,
      exceptProviders,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message, code: result.code },
        { status: result.status }
      );
    }

    return NextResponse.json(
      { order: result.order, balance: result.balance },
      { status: 201 }
    );
  } catch (err) {
    console.error("Buy number error:", err);
    return NextResponse.json({ error: "Failed to purchase number" }, { status: 500 });
  }
}
