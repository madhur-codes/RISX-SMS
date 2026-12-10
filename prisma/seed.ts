import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const resolvedUrl = [
  process.env.DATABASE_URL,
  process.env.POSTGRES_URL_NON_POOLING,
  process.env.POSTGRES_PRISMA_URL,
  process.env.POSTGRES_URL,
].find(
  (v) => typeof v === "string" && (v.startsWith("postgresql://") || v.startsWith("postgres://"))
);

const prisma = new PrismaClient(
  resolvedUrl ? { datasources: { db: { url: resolvedUrl } } } : undefined
);

async function main() {
  const adminEmail = "admin@risxsms.pro";
  const demoEmail = "risx@risxsms.pro";

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "RISX Admin",
        email: adminEmail,
        passwordHash: await bcrypt.hash("Admin@123456", 10),
        role: "ADMIN",
        telegramUsername: "@RISXSMS_Support",
        balance: 5000,
        currency: "INR",
        apiKey: `risx_${crypto.randomBytes(16).toString("hex")}`,
        referralCode: "RISXADMN",
      },
    });
  }

  let demoUser = await prisma.user.findUnique({ where: { email: demoEmail } });
  if (!demoUser) {
    demoUser = await prisma.user.create({
      data: {
        name: "Risx",
        email: demoEmail,
        passwordHash: await bcrypt.hash("Risx@123456", 10),
        role: "USER",
        telegramUsername: "@RisxUser",
        balance: 250,
        currency: "INR",
        apiKey: `risx_${crypto.randomBytes(16).toString("hex")}`,
        referralCode: "RISX2026",
      },
    });

    await prisma.transaction.create({
      data: {
        userId: demoUser.id,
        type: "BONUS",
        amount: 250,
        balanceBefore: 0,
        balanceAfter: 250,
        description: "Welcome starter balance",
      },
    });
  }

  await prisma.systemConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      siteName: "RISX-SMS",
      upstreamApiUrl: process.env.SASTASMS_API_URL || "https://sastasms.pro/stubs/handler_api.php",
      upstreamApiKey: process.env.SASTASMS_API_KEY || "",
      markupPercent: 20,
      minMarkupInr: 1,
      affiliatePercent: 20,
      upiId: "risxsms@upi",
      upiNote: "Pay via any UPI app and submit your 12-digit UTR number.",
      cryptoAddress: "TYourUSDTTRC20AddressHere",
      cryptoFeePercent: 3,
      supportTelegram: "@RISXSMS_Support",
      supportWhatsapp: "+91 9000000000",
      supportEmail: "support@risxsms.pro",
      serviceNoticesJson: JSON.stringify({
        tg: "Tip: Use Telegram X from the Play Store or official Desktop client for highest OTP delivery rate.",
      }),
    },
  });

  await prisma.giftCode.upsert({
    where: { code: "WELCOME50" },
    update: {},
    create: {
      code: "WELCOME50",
      amount: 50,
      maxUses: 500,
      active: true,
    },
  });

  console.log("Seed completed: admin@risxsms.pro / Admin@123456, risx@risxsms.pro / Risx@123456, gift code WELCOME50");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
