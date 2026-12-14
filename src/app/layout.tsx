import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ToastProvider } from "@/components/ToastProvider";

const baseUrl = (process.env.NEXT_PUBLIC_CANONICAL_URL || "https://risxsms.vercel.app").replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "RISX-SMS — Cheapest Virtual Numbers For OTP",
    template: "%s | RISX-SMS",
  },
  description:
    "Instant SMS verification with virtual numbers from 180+ countries. Powered by high-speed OTP routing, webhooks, and developer API.",
  keywords: [
    "RISX-SMS",
    "virtual numbers",
    "OTP verification",
    "SMS verification",
    "temporary phone number",
    "India OTP",
    "WhatsApp OTP",
    "Telegram OTP",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: baseUrl,
    siteName: "RISX-SMS",
    title: "RISX-SMS — Cheapest Virtual Numbers For OTP",
    description:
      "Instant SMS verification with virtual numbers from 180+ countries. Powered by high-speed OTP routing, webhooks, and developer API.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "RISX-SMS — Cheapest Virtual Numbers For OTP",
    description:
      "Instant SMS verification with virtual numbers from 180+ countries. Powered by high-speed OTP routing, webhooks, and developer API.",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "OKvZoIDHiq6q8YG_CjohntjnATDMkjsLgnYWxIJY-QE",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
