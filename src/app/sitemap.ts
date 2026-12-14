import type { MetadataRoute } from "next";

const baseUrl = (process.env.NEXT_PUBLIC_CANONICAL_URL || "https://risxsms.vercel.app").replace(/\/+$/, "");
const lastModified = "2026-12-14T00:00:00.000Z";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "", changeFrequency: "daily", priority: 1.0 },
    { path: "/docs", changeFrequency: "weekly", priority: 0.8 },
    { path: "/faq", changeFrequency: "weekly", priority: 0.7 },
    { path: "/earn", changeFrequency: "weekly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
    { path: "/login", changeFrequency: "monthly", priority: 0.5 },
    { path: "/register", changeFrequency: "monthly", priority: 0.5 },
    { path: "/terms", changeFrequency: "monthly", priority: 0.3 },
    { path: "/privacy-policy", changeFrequency: "monthly", priority: 0.3 },
    { path: "/refund-policy", changeFrequency: "monthly", priority: 0.3 },
    { path: "/cookie-policy", changeFrequency: "monthly", priority: 0.3 },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
