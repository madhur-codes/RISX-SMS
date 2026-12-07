import { prisma } from "./prisma";

export async function getSystemConfig() {
  let config = await prisma.systemConfig.findUnique({ where: { id: 1 } });
  if (!config) {
    config = await prisma.systemConfig.create({
      data: {
        id: 1,
        siteName: process.env.NEXT_PUBLIC_SITE_NAME || "RISX-SMS",
        upstreamApiUrl:
          process.env.SASTASMS_API_URL || "https://sastasms.pro/stubs/handler_api.php",
        upstreamApiKey: process.env.SASTASMS_API_KEY || "",
      },
    });
  }

  const effectiveKey = config.upstreamApiKey || process.env.SASTASMS_API_KEY || "";
  return {
    ...config,
    effectiveUpstreamApiKey: effectiveKey,
  };
}

export function parseServiceNotices(jsonStr: string): Record<string, string> {
  try {
    const parsed = JSON.parse(jsonStr);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}
