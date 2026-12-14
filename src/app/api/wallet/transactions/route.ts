import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } }
    );
  }

  const sp = request.nextUrl.searchParams;
  const type = sp.get("type") || "all";
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const limit = Math.min(200, Math.max(10, Number(sp.get("limit") || 200) || 200));

  const where: Record<string, unknown> = { userId: user.id };
  if (type !== "all") {
    where.type = type;
  }

  const [transactions, depositRequests, totalTransactions] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.depositRequest.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.transaction.count({ where }),
  ]);

  return NextResponse.json(
    { transactions, depositRequests, totalTransactions },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
