import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (typeof body.currency === "string" && ["INR", "USD", "EUR"].includes(body.currency)) {
    data.currency = body.currency;
  }
  if (typeof body.soundOnCode === "boolean") data.soundOnCode = body.soundOnCode;
  if (typeof body.soundOnNumber === "boolean") data.soundOnNumber = body.soundOnNumber;
  if (typeof body.emailNotifications === "boolean") {
    data.emailNotifications = body.emailNotifications;
  }
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    data.name = body.name.trim();
  }
  if (typeof body.telegramUsername === "string") {
    data.telegramUsername = body.telegramUsername.trim() || null;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    select: {
      currency: true,
      soundOnCode: true,
      soundOnNumber: true,
      emailNotifications: true,
      name: true,
      telegramUsername: true,
    },
  });

  return NextResponse.json({ user: updated });
}
