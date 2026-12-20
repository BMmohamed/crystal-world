import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/catalog";
import { siteUrl } from "@/lib/orders";
import { POLICY_PAGES } from "@/content/policies";

export const revalidate = 3600;

/** Slug + updated_at only — cheap even at thousands of products. URLs are locale-neutral (cookie-driven). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getSitemapEntries().catch((err) => {
    console.error("[sitemap]", err);
    return [];
  });
  return [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    ...POLICY_PAGES.map((p) => ({ url: `${base}/policies/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    ...products.map((p) => ({
      url: `${base}/product/${encodeURIComponent(p.slug)}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
