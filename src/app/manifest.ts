import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RISX-SMS — Virtual Numbers & Instant OTP",
    short_name: "RISX-SMS",
    description:
      "Instant virtual phone numbers across 180+ countries for fast SMS OTP verification.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#090B10",
    theme_color: "#4F83FF",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
      {
        src: "/icon",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
