import type { MetadataRoute } from "next";

const baseUrl = (process.env.NEXT_PUBLIC_CANONICAL_URL || "https://risxsms.vercel.app").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/dashboard", "/affiliate", "/api/", "/stubs/", "/reset-password"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
