import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

// Private, link-only areas stay out of search results.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/app", "/api", "/pay/", "/invoice/", "/client/", "/accept-invite", "/auth/callback"],
      },
    ],
    sitemap: `${siteConfig.siteUrl}/sitemap.xml`,
  };
}
