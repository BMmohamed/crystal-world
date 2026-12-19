import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/orders";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/order", "/api", "/wishlist"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
