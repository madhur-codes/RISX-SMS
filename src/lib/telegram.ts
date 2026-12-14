import { getSystemConfig } from "./config";

export interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
}

export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: TelegramChat;
  date: number;
  text?: string;
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

export interface InlineKeyboardButton {
  text: string;
  callback_data?: string;
  url?: string;
}

export interface InlineKeyboardMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

export interface ReplyKeyboardMarkup {
  keyboard: Array<Array<{ text: string }>>;
  resize_keyboard?: boolean;
  one_time_keyboard?: boolean;
}

export function escapeHtml(input: unknown): string {
  const str = String(input ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function callTelegramApi<T = unknown>(
  method: string,
  payload: Record<string, unknown> = {},
  tokenOverride?: string
): Promise<{ ok: true; result: T } | { ok: false; description: string }> {
  const cfg = await getSystemConfig();
  const token = (tokenOverride ?? cfg.effectiveTelegramBotToken).trim();
  if (!token) {
    return { ok: false, description: "Telegram Bot Token is not configured" };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    const json = (await res.json()) as {
      ok: boolean;
      result?: T;
      description?: string;
    };

    if (!json.ok) {
      return {
        ok: false,
        description: json.description || `Telegram HTTP ${res.status}`,
      };
    }

    return { ok: true, result: json.result as T };
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "Telegram API unreachable",
    };
  }
}

export async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  options: {
    replyMarkup?: InlineKeyboardMarkup | ReplyKeyboardMarkup | { remove_keyboard: true };
    disablePreview?: boolean;
    tokenOverride?: string;
  } = {}
) {
  return callTelegramApi<TelegramMessage>(
    "sendMessage",
    {
      chat_id: chatId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: options.disablePreview ?? true,
      ...(options.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
    },
    options.tokenOverride
  );
}

export async function editTelegramMessage(
  chatId: number | string,
  messageId: number,
  text: string,
  options: {
    replyMarkup?: InlineKeyboardMarkup;
    disablePreview?: boolean;
    tokenOverride?: string;
  } = {}
) {
  return callTelegramApi<TelegramMessage | boolean>(
    "editMessageText",
    {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: options.disablePreview ?? true,
      ...(options.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
    },
    options.tokenOverride
  );
}

export async function sendTelegramPhoto(
  chatId: number | string,
  photoBuffer: Buffer,
  filename: string,
  caption: string,
  options: {
    replyMarkup?: InlineKeyboardMarkup | ReplyKeyboardMarkup | { remove_keyboard: true };
    tokenOverride?: string;
  } = {}
): Promise<{ ok: true; result: TelegramMessage } | { ok: false; description: string }> {
  const cfg = await getSystemConfig();
  const token = (options.tokenOverride ?? cfg.effectiveTelegramBotToken).trim();
  if (!token) {
    return { ok: false, description: "Telegram Bot Token is not configured" };
  }

  try {
    const form = new FormData();
    form.append("chat_id", String(chatId));
    form.append("caption", caption);
    form.append("parse_mode", "HTML");
    if (options.replyMarkup) {
      form.append("reply_markup", JSON.stringify(options.replyMarkup));
    }
    form.append("photo", new Blob([new Uint8Array(photoBuffer)], { type: "image/png" }), filename);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      body: form,
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);

    const json = (await res.json()) as {
      ok: boolean;
      result?: TelegramMessage;
      description?: string;
    };

    if (!json.ok) {
      return {
        ok: false,
        description: json.description || `Telegram HTTP ${res.status}`,
      };
    }

    return { ok: true, result: json.result as TelegramMessage };
  } catch (err) {
    return {
      ok: false,
      description: err instanceof Error ? err.message : "Telegram API unreachable",
    };
  }
}

export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string,
  showAlert = false
) {
  return callTelegramApi<boolean>("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text: text.slice(0, 190) } : {}),
    show_alert: showAlert,
  });
}

export async function getTelegramMe(tokenOverride?: string) {
  return callTelegramApi<{ id: number; username?: string; first_name?: string }>(
    "getMe",
    {},
    tokenOverride
  );
}

export async function setTelegramWebhook(
  webhookUrl: string,
  secretToken?: string,
  tokenOverride?: string
) {
  return callTelegramApi<boolean>(
    "setWebhook",
    {
      url: webhookUrl,
      ...(secretToken ? { secret_token: secretToken } : {}),
      allowed_updates: ["message", "callback_query"],
      drop_pending_updates: false,
    },
    tokenOverride
  );
}

export async function setTelegramMyCommands(tokenOverride?: string) {
  return callTelegramApi<boolean>(
    "setMyCommands",
    {
      commands: [
        { command: "start", description: "Main menu & account setup" },
        { command: "buy", description: "Buy a virtual SMS number" },
        { command: "orders", description: "View active orders & OTPs" },
        { command: "balance", description: "Wallet balance & API key" },
        { command: "deposit", description: "Add funds via UPI or Crypto" },
        { command: "redeem", description: "Redeem a gift code" },
        { command: "refer", description: "Refer & earn commission" },
        { command: "support", description: "Contact support" },
        { command: "myid", description: "Show your Telegram ID" },
        { command: "admin", description: "Admin panel (admins only)" },
      ],
    },
    tokenOverride
  );
}

export async function notifyAdminsNewDeposit(params: {
  depositId: string;
  method: string;
  amount: number;
  feeAmount: number;
  referenceCode: string;
  userName: string;
  userEmail: string;
  userTelegramId?: string | null;
  userTelegramUsername?: string | null;
}) {
  const cfg = await getSystemConfig();
  if (!cfg.effectiveTelegramBotToken || cfg.effectiveTelegramAdminIds.length === 0) {
    return;
  }

  const userTag = params.userTelegramUsername
    ? `${escapeHtml(params.userName)} (${escapeHtml(params.userTelegramUsername)})`
    : escapeHtml(params.userName);
  const idInfo = params.userTelegramId
    ? `TG ID: <code>${escapeHtml(params.userTelegramId)}</code>`
    : `Email: <code>${escapeHtml(params.userEmail)}</code>`;

  const lines = [
    `🔔 <b>New Deposit Request</b>`,
    ``,
    `👤 User: ${userTag}`,
    `🆔 ${idInfo}`,
    `💳 Method: <b>${escapeHtml(params.method)}</b>`,
    `💰 Amount: <b>₹${params.amount.toFixed(2)}</b>${
      params.feeAmount > 0 ? ` (+₹${params.feeAmount.toFixed(2)} fee)` : ""
    }`,
    `🧾 UTR / TxID: <code>${escapeHtml(params.referenceCode)}</code>`,
    `🆔 Request ID: <code>${escapeHtml(params.depositId)}</code>`,
  ];

  const replyMarkup: InlineKeyboardMarkup = {
    inline_keyboard: [
      [
        {
          text: `✅ Approve ₹${params.amount.toFixed(2)}`,
          callback_data: `adm:dep_ok:${params.depositId}`,
        },
        {
          text: `❌ Reject`,
          callback_data: `adm:dep_no:${params.depositId}`,
        },
      ],
    ],
  };

  await Promise.allSettled(
    cfg.effectiveTelegramAdminIds.map((adminId) =>
      sendTelegramMessage(adminId, lines.join("\n"), { replyMarkup })
    )
  );
}

export async function notifyUserDepositResult(params: {
  telegramId?: string | null;
  approved: boolean;
  amount: number;
  method: string;
  referenceCode: string;
  newBalance?: number;
  note?: string | null;
}) {
  if (!params.telegramId) return;
  const cfg = await getSystemConfig();
  if (!cfg.effectiveTelegramBotToken) return;

  const text = params.approved
    ? [
        `✅ <b>Deposit Approved!</b>`,
        ``,
        `💰 Credited: <b>₹${params.amount.toFixed(2)}</b> (${escapeHtml(params.method)})`,
        `🧾 Reference: <code>${escapeHtml(params.referenceCode)}</code>`,
        ...(typeof params.newBalance === "number"
          ? [`👛 New Balance: <b>₹${params.newBalance.toFixed(2)}</b>`]
          : []),
      ].join("\n")
    : [
        `❌ <b>Deposit Rejected</b>`,
        ``,
        `💰 Amount: ₹${params.amount.toFixed(2)} (${escapeHtml(params.method)})`,
        `🧾 Reference: <code>${escapeHtml(params.referenceCode)}</code>`,
        ...(params.note ? [`📝 Reason: ${escapeHtml(params.note)}`] : []),
        `Need help? Tap /support.`,
      ].join("\n");

  await sendTelegramMessage(params.telegramId, text).catch(() => {});
}

export async function sendTelegramPasswordReset(params: {
  telegramId?: string | null;
  name: string;
  resetUrl: string;
}): Promise<boolean> {
  if (!params.telegramId) return false;
  const cfg = await getSystemConfig();
  if (!cfg.effectiveTelegramBotToken) return false;

  const text = [
    `🔑 <b>Password Reset Request</b>`,
    ``,
    `Hi ${escapeHtml(params.name)}, tap the button below within 30 minutes to set a new password for your ${escapeHtml(cfg.siteName)} account.`,
    ``,
    `If you did not request this, ignore this message.`,
  ].join("\n");

  const res = await sendTelegramMessage(params.telegramId, text, {
    replyMarkup: {
      inline_keyboard: [[{ text: "🔑 Reset Password", url: params.resetUrl }]],
    },
  }).catch(() => ({ ok: false }));

  return Boolean(res && "ok" in res && res.ok);
}

export async function notifyReferrerCommission(params: {
  telegramId?: string | null;
  refereeName: string;
  depositAmount: number;
  commissionAmount: number;
  ratePercent: number;
  newBalance: number;
}) {
  if (!params.telegramId) return;
  const cfg = await getSystemConfig();
  if (!cfg.effectiveTelegramBotToken) return;

  const text = [
    `🎉 <b>Referral Bonus Credited!</b>`,
    ``,
    `👤 Referral: ${escapeHtml(params.refereeName)}`,
    `💳 Deposit: ₹${params.depositAmount.toFixed(2)}`,
    `💸 Your ${params.ratePercent}% Bonus: <b>+₹${params.commissionAmount.toFixed(2)}</b>`,
    `👛 New Balance: <b>₹${params.newBalance.toFixed(2)}</b>`,
  ].join("\n");

  await sendTelegramMessage(params.telegramId, text).catch(() => {});
}
