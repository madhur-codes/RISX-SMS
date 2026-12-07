import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSystemConfig } from "@/lib/config";
import { round2 } from "@/lib/currency";
import {
  buyNumberForUser,
  regetOrderForUser,
  syncOrderWithUpstream,
  updateOrderStatusForUser,
} from "@/lib/orders";
import {
  fetchServiceCountryOffers,
  fetchUpstreamCountries,
  fetchUpstreamProviders,
  fetchUpstreamServices,
} from "@/lib/sastasms";

function respond(isJson: boolean, jsonBody: unknown, plainText: string, status = 200) {
  if (isJson) {
    return NextResponse.json(jsonBody, { status });
  }
  return new NextResponse(plainText, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function handleApi(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const isJson = sp.get("format") === "json";
  const action = sp.get("action") || "";

  if (!action) {
    return respond(isJson, { status: "ERROR", error: "NO_ACTION" }, "NO_ACTION", 400);
  }

  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  const xApiKey = request.headers.get("x-api-key")?.trim();
  const apiKey = sp.get("api_key")?.trim() || bearer || xApiKey || "";

  if (!apiKey) {
    return respond(isJson, { status: "ERROR", error: "BAD_KEY" }, "BAD_KEY", 401);
  }

  const user = await prisma.user.findUnique({ where: { apiKey } });
  if (!user) {
    return respond(isJson, { status: "ERROR", error: "BAD_KEY" }, "BAD_KEY", 401);
  }

  const cfg = await getSystemConfig();

  switch (action) {
    case "getBalance": {
      const bal = round2(user.balance);
      return respond(
        isJson,
        { status: "OK", balance: bal, currency: "INR" },
        `ACCESS_BALANCE:${bal.toFixed(2)}`
      );
    }

    case "getServicesList":
    case "getServices": {
      const svcFilter = sp.get("service");
      const res = await fetchUpstreamServices();
      const map: Record<string, unknown> = {};
      for (const svc of res.services) {
        if (svcFilter && svc.code !== svcFilter) continue;
        map[svc.code] = svc;
      }
      return NextResponse.json({
        status: "OK",
        total: Object.keys(map).length,
        services: map,
      });
    }

    case "getCountries": {
      const svc = sp.get("service") || undefined;
      const res = await fetchUpstreamCountries(svc);
      return NextResponse.json({
        status: "OK",
        total: Object.keys(res.countries).length,
        countries: res.countries,
      });
    }

    case "getPrices":
    case "getPricesV2": {
      const service = sp.get("service");
      if (!service) {
        return respond(isJson, { status: "ERROR", error: "MISSING_PARAMS" }, "MISSING_PARAMS", 400);
      }
      const country = sp.get("country");
      const res = await fetchServiceCountryOffers(service);
      const data: Record<string, Record<string, { cost: number; count: number }>> = {};
      for (const o of res.offers) {
        if (country && o.country_code !== country) continue;
        data[o.country_code] = { [service]: { cost: o.price, count: o.qty } };
      }
      return NextResponse.json({ status: "OK", data, currency: "INR" });
    }

    case "getProviders": {
      const service = sp.get("service");
      const country = sp.get("country");
      if (!service || !country) {
        return respond(isJson, { status: "ERROR", error: "MISSING_PARAMS" }, "MISSING_PARAMS", 400);
      }
      const res = await fetchUpstreamProviders(service, country);
      if (!res.ok) {
        return respond(
          isJson,
          { status: "ERROR", error: res.code, message: res.error },
          res.code,
          400
        );
      }
      return NextResponse.json({
        status: "OK",
        service,
        country,
        total: res.providers.length,
        countries: res.providers,
      });
    }

    case "getNumber":
    case "getNumberV2": {
      const service = sp.get("service") || "";
      if (!service) {
        return respond(isJson, { status: "ERROR", error: "MISSING_PARAMS" }, "MISSING_PARAMS", 400);
      }
      const country = sp.get("country") || undefined;
      const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
      const operator = sp.get("operator") || undefined;
      const exceptProviders = sp.get("exceptProviders") || undefined;

      const res = await buyNumberForUser({
        userId: user.id,
        service,
        country: country === "any" ? undefined : country,
        maxPrice,
        operator,
        exceptProviders,
      });

      if (!res.ok) {
        return respond(
          isJson,
          { status: "ERROR", error: res.code, message: res.message },
          res.code,
          res.status
        );
      }

      const o = res.order;
      return respond(
        isJson,
        {
          status: "OK",
          order_id: o.id,
          activation_id: o.id,
          number: o.phoneNumber,
          phone_number: o.phoneNumber,
          service: o.serviceName,
          service_code: o.serviceCode,
          country: o.countryName,
          country_code: o.countryCode,
          price: o.sellPrice,
          currency: "INR",
          provider_id: o.providerId,
          multi_sms: o.multiSms,
          expires_in: 1200,
          cancel_lock: o.cancelLockSeconds,
          created_at_ts: Math.floor(o.createdAt.getTime() / 1000),
          server_time: Math.floor(Date.now() / 1000),
        },
        `ACCESS_NUMBER:${o.id}:${o.phoneNumber || ""}`
      );
    }

    case "getStatus":
    case "getStatusV2": {
      const id = Number(sp.get("id"));
      if (!Number.isInteger(id)) {
        return respond(
          isJson || action === "getStatusV2",
          { status: "ERROR", error: "NO_ACTIVATION" },
          "NO_ACTIVATION",
          404
        );
      }
      const order = await prisma.order.findFirst({ where: { id, userId: user.id } });
      if (!order) {
        return respond(
          isJson || action === "getStatusV2",
          { status: "ERROR", error: "NO_ACTIVATION" },
          "NO_ACTIVATION",
          404
        );
      }
      const synced = await syncOrderWithUpstream(order.id);
      if (!synced) {
        return respond(
          isJson || action === "getStatusV2",
          { status: "ERROR", error: "NO_ACTIVATION" },
          "NO_ACTIVATION",
          404
        );
      }

      const allSms: Array<{ code: string; text: string; time?: string }> = (() => {
        try {
          return JSON.parse(synced.allSmsJson || "[]");
        } catch {
          return [];
        }
      })();

      if (action === "getStatusV2" || isJson) {
        return NextResponse.json({
          status: synced.status,
          code: synced.otpCode,
          text: synced.smsText,
          sms: synced.otpCode ? { code: synced.otpCode, text: synced.smsText || synced.otpCode } : null,
          all_codes: allSms.map((s) => s.code),
          all_sms: allSms,
          number: synced.phoneNumber,
          activation_id: synced.id,
          order_id: synced.id,
          price: synced.sellPrice,
          provider_id: synced.providerId,
          can_get_next: synced.multiSms && synced.status !== "cancelled" && synced.status !== "expired",
        });
      }

      if (synced.status === "cancelled" || synced.status === "expired") {
        return respond(false, null, "STATUS_CANCEL");
      }
      if (synced.otpCode) {
        return respond(false, null, `STATUS_OK:${synced.otpCode}`);
      }
      return respond(false, null, "STATUS_WAIT_CODE");
    }

    case "setStatus": {
      const id = Number(sp.get("id"));
      const statusVal = Number(sp.get("status"));
      if (!Number.isInteger(id)) {
        return respond(isJson, { status: "ERROR", error: "NO_ACTIVATION" }, "NO_ACTIVATION", 404);
      }
      const order = await prisma.order.findFirst({ where: { id, userId: user.id } });
      if (!order) {
        return respond(isJson, { status: "ERROR", error: "NO_ACTIVATION" }, "NO_ACTIVATION", 404);
      }
      const res = await updateOrderStatusForUser({ order, statusAction: statusVal });
      if (!res.ok) {
        return respond(
          isJson,
          {
            status: "ERROR",
            error: res.code,
            message: res.message,
            ...(res.waitSeconds ? { wait_seconds: res.waitSeconds } : {}),
          },
          res.code,
          400
        );
      }
      return respond(isJson, { status: "OK", code: res.code }, res.code);
    }

    case "regetNumber": {
      const id = Number(sp.get("id"));
      if (!Number.isInteger(id)) {
        return respond(isJson, { status: "ERROR", error: "NO_ACTIVATION" }, "NO_ACTIVATION", 404);
      }
      const res = await regetOrderForUser(id, user.id);
      if (!res.ok) {
        return respond(isJson, { status: "ERROR", error: res.code, message: res.message }, res.code, 400);
      }
      return respond(
        isJson,
        {
          status: "OK",
          new_order_id: res.order.id,
          new_activation_id: res.order.id,
          number: res.order.phoneNumber,
          price: res.order.sellPrice,
          currency: "INR",
          expires_in: 1200,
        },
        `REGET_NUMBER_OK:${res.order.id}:${res.order.phoneNumber || ""}`
      );
    }

    case "getOrders": {
      const limit = sp.get("limit") ? Math.min(500, Math.max(1, Number(sp.get("limit")))) : 100;
      const page = sp.get("page") ? Math.max(1, Number(sp.get("page"))) : 1;
      const status = sp.get("status");
      const where: Record<string, unknown> = { userId: user.id };
      if (status) where.status = status;
      const [total, orders] = await Promise.all([
        prisma.order.count({ where }),
        prisma.order.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (page - 1) * limit,
          take: limit,
        }),
      ]);
      return NextResponse.json({
        status: "OK",
        total,
        page,
        limit,
        total_pages: Math.max(1, Math.ceil(total / limit)),
        site: cfg.siteName,
        orders: orders.map((o) => ({
          order_id: o.id,
          activation_id: o.id,
          service_code: o.serviceCode,
          service: o.serviceName,
          country_code: o.countryCode,
          country: o.countryName,
          number: o.phoneNumber,
          code: o.otpCode,
          text: o.smsText,
          price: o.sellPrice,
          currency: o.currency,
          status: o.status,
          provider_id: o.providerId,
          created_at: o.createdAt,
          completed_at: o.completedAt,
        })),
      });
    }

    case "getActiveActivations": {
      const active = await prisma.order.findMany({
        where: { userId: user.id, status: { in: ["pending", "active", "waiting_next"] } },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      if (active.length === 0) {
        return NextResponse.json({
          status: "NO_ACTIVATIONS",
          total: 0,
          activeActivations: [],
        });
      }
      return NextResponse.json({
        status: "success",
        total: active.length,
        server_time: Math.floor(Date.now() / 1000),
        activeActivations: active.map((o) => {
          const allSms = (() => {
            try {
              return JSON.parse(o.allSmsJson || "[]");
            } catch {
              return [];
            }
          })();
          const secondsLeft = o.expiresAt
            ? Math.max(0, Math.floor((o.expiresAt.getTime() - Date.now()) / 1000))
            : 0;
          return {
            activationId: String(o.id),
            serviceCode: o.serviceCode,
            phoneNumber: o.phoneNumber,
            activationCost: o.sellPrice,
            activationStatus: o.otpCode ? "4" : "1",
            code: o.otpCode,
            text: o.smsText,
            smsCount: allSms.length,
            allSms,
            canGetAnotherSms: o.multiSms,
            seconds_left: secondsLeft,
            can_cancel: !o.otpCode,
            dbStatus: o.status,
            activationTime: o.createdAt,
          };
        }),
      });
    }

    default:
      return respond(isJson, { status: "ERROR", error: "BAD_ACTION" }, "BAD_ACTION", 400);
  }
}

export async function GET(request: NextRequest) {
  return handleApi(request);
}

export async function POST(request: NextRequest) {
  return handleApi(request);
}
