import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "API Documentation",
  description:
    "RISX-SMS developer API reference for SMS-Activate protocol compatibility, webhooks, and programmatic OTP purchases.",
  alternates: {
    canonical: "/docs",
  },
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
