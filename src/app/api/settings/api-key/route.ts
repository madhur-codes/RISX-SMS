import { NextResponse } from "next/server";
import { generateApiKey, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const apiKey = generateApiKey();
  await prisma.user.update({
    where: { id: user.id },
    data: { apiKey },
  });

  return NextResponse.json({ apiKey });
}
