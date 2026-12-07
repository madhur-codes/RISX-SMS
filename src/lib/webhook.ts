import crypto from "crypto";
import { prisma } from "./prisma";

export function isValidPublicWebhookUrl(rawUrl: string): { valid: boolean; reason?: string } {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") {
      return { valid: false, reason: "Webhook URL must use https://" };
    }
    if (parsed.username || parsed.password) {
      return { valid: false, reason: "Credentials in webhook URL are not allowed" };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return { valid: false, reason: "Private or localhost webhook URLs are not allowed" };
    }
    const port = parsed.port;
    if (port && ["22", "25", "3306", "5432", "6379"].includes(port)) {
      return { valid: false, reason: "Restricted port in webhook URL" };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Invalid URL format" };
  }
}

export interface WebhookSmsPayload {
  activationId: string;
  orderId: string;
  service: string;
  text: string;
  code: string;
  country: number;
  receivedAt: string;
}

export async function dispatchUserWebhook(params: {
  userId: string;
  event: "sms" | "test";
  sequence?: number;
  payload: WebhookSmsPayload;
}) {
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: {
      id: true,
      webhookUrl: true,
      webhookEnabled: true,
      webhookSecret: true,
      webhookFailCount: true,
    },
  });

  if (!user || !user.webhookUrl) {
    return { skipped: true, reason: "No webhook URL configured" };
  }
  if (params.event === "sms" && !user.webhookEnabled) {
    return { skipped: true, reason: "Webhook disabled" };
  }

  const check = isValidPublicWebhookUrl(user.webhookUrl);
  if (!check.valid) {
    return { skipped: true, reason: check.reason };
  }

  const rawBody = JSON.stringify(params.payload);
  const secret = user.webhookSecret || "unconfigured";
  const sigHex = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const deliveryId = crypto.randomUUID();
  const timestamp = String(Math.floor(Date.now() / 1000));

  const start = Date.now();
  let statusCode: number | null = null;
  let success = false;
  let errorMessage: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(user.webhookUrl, {
      method: "POST",
      redirect: "manual",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "X-Signature": sigHex,
        "X-Webhook-Signature": `sha256=${sigHex}`,
        "X-Webhook-Delivery": deliveryId,
        "X-Webhook-Sequence": String(params.sequence ?? 1),
        "X-Webhook-Event": params.event,
        "X-Webhook-Timestamp": timestamp,
      },
      body: rawBody,
    });
    clearTimeout(timer);
    statusCode = res.status;
    success = res.status >= 200 && res.status < 300;
    if (!success) {
      errorMessage = `HTTP ${res.status} (redirects not followed)`;
    }
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : "Delivery failed";
  }

  const durationMs = Date.now() - start;

  await prisma.webhookDelivery.create({
    data: {
      userId: user.id,
      event: params.event,
      payloadJson: rawBody,
      statusCode,
      success,
      errorMessage,
      durationMs,
    },
  });

  if (success) {
    if (user.webhookFailCount > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: { webhookFailCount: 0 },
      });
    }
  } else if (params.event === "sms") {
    const nextFail = user.webhookFailCount + 1;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        webhookFailCount: nextFail,
        webhookEnabled: nextFail >= 50 ? false : user.webhookEnabled,
      },
    });
  }

  return { success, statusCode, errorMessage, durationMs, deliveryId };
}
