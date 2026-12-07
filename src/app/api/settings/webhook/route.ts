import { NextResponse } from "next/server";
import { generateWebhookSecret, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dispatchUserWebhook, isValidPublicWebhookUrl } from "@/lib/webhook";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deliveries = await prisma.webhookDelivery.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({
    webhookUrl: user.webhookUrl,
    webhookEnabled: user.webhookEnabled,
    webhookSecret: user.webhookSecret,
    webhookFailCount: user.webhookFailCount,
    deliveries,
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const action = String(body.action || "save");

  if (action === "regenerate_secret") {
    const webhookSecret = generateWebhookSecret();
    await prisma.user.update({
      where: { id: user.id },
      data: { webhookSecret },
    });
    return NextResponse.json({ webhookSecret });
  }

  if (action === "test") {
    const result = await dispatchUserWebhook({
      userId: user.id,
      event: "test",
      sequence: 1,
      payload: {
        activationId: "000000000",
        orderId: "0",
        service: "tg",
        text: "Your RISX-SMS test OTP code is 247834",
        code: "247834",
        country: 22,
        receivedAt: new Date().toISOString(),
      },
    });
    return NextResponse.json(result);
  }

  const rawUrl = String(body.webhookUrl || "").trim();
  const enabled = Boolean(body.webhookEnabled);

  if (rawUrl) {
    const check = isValidPublicWebhookUrl(rawUrl);
    if (!check.valid) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }
  } else if (enabled) {
    return NextResponse.json(
      { error: "Please provide a valid https:// webhook URL before enabling" },
      { status: 400 }
    );
  }

  const secret = user.webhookSecret || (rawUrl ? generateWebhookSecret() : null);

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      webhookUrl: rawUrl || null,
      webhookEnabled: enabled,
      webhookSecret: secret,
      webhookFailCount: 0,
    },
    select: {
      webhookUrl: true,
      webhookEnabled: true,
      webhookSecret: true,
      webhookFailCount: true,
    },
  });

  return NextResponse.json(updated);
}
