import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { clearSystemConfigCache } from "@/lib/config";
import { prisma } from "@/lib/prisma";
import { clearUpstreamCache, fetchUpstreamBalance } from "@/lib/sastasms";

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (typeof body.siteName === "string" && body.siteName.trim()) {
    data.siteName = body.siteName.trim();
  }
  if (typeof body.upstreamApiUrl === "string" && body.upstreamApiUrl.trim()) {
    data.upstreamApiUrl = body.upstreamApiUrl.trim();
  }
  if (typeof body.upstreamApiKey === "string" && body.upstreamApiKey.trim() !== "") {
    data.upstreamApiKey = body.upstreamApiKey.trim();
  }
  if (body.clearUpstreamApiKey === true) {
    data.upstreamApiKey = "";
  }
  if (typeof body.markupPercent === "number" && body.markupPercent >= 0) {
    data.markupPercent = body.markupPercent;
  }
  if (typeof body.minMarkupInr === "number" && body.minMarkupInr >= 0) {
    data.minMarkupInr = body.minMarkupInr;
  }
  if (typeof body.affiliatePercent === "number" && body.affiliatePercent >= 0) {
    data.affiliatePercent = body.affiliatePercent;
  }
  if (typeof body.upiId === "string") data.upiId = body.upiId.trim();
  if (typeof body.upiNote === "string") data.upiNote = body.upiNote.trim();
  if (typeof body.cryptoAddress === "string") data.cryptoAddress = body.cryptoAddress.trim();
  if (typeof body.cryptoFeePercent === "number" && body.cryptoFeePercent >= 0) {
    data.cryptoFeePercent = body.cryptoFeePercent;
  }
  if (typeof body.supportTelegram === "string") data.supportTelegram = body.supportTelegram.trim();
  if (typeof body.supportWhatsapp === "string") data.supportWhatsapp = body.supportWhatsapp.trim();
  if (typeof body.supportEmail === "string") data.supportEmail = body.supportEmail.trim();
  if (typeof body.telegramBotToken === "string" && body.telegramBotToken.trim() !== "") {
    data.telegramBotToken = body.telegramBotToken.trim();
  }
  if (body.clearTelegramBotToken === true) {
    data.telegramBotToken = "";
  }
  if (typeof body.telegramBotUsername === "string") {
    data.telegramBotUsername = body.telegramBotUsername.trim().replace(/^@/, "");
  }
  if (typeof body.telegramAdminIds === "string") {
    data.telegramAdminIds = body.telegramAdminIds.trim();
  }
  if (typeof body.telegramWebhookSecret === "string" && body.telegramWebhookSecret.trim() !== "") {
    data.telegramWebhookSecret = body.telegramWebhookSecret.trim();
  }
  if (typeof body.serviceNoticesJson === "string") {
    try {
      JSON.parse(body.serviceNoticesJson);
      data.serviceNoticesJson = body.serviceNoticesJson;
    } catch {
      return NextResponse.json({ error: "serviceNoticesJson must be valid JSON" }, { status: 400 });
    }
  }

  const updated = await prisma.systemConfig.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });

  clearSystemConfigCache();
  clearUpstreamCache();

  let upstreamTest: { ok: boolean; balance?: number; error?: string } | null = null;
  if (body.testConnection) {
    const res = await fetchUpstreamBalance();
    upstreamTest = res.ok
      ? { ok: true, balance: res.data.balance }
      : { ok: false, error: res.message };
  }

  return NextResponse.json({ ok: true, updated, upstreamTest });
}
