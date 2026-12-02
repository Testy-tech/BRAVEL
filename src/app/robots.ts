import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/supabase/env";

/** Public marketing pages are crawlable; the logged-in app, admin and auth callbacks are not. */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/dashboard", "/settings", "/onboarding", "/admin", "/auth/", "/update-password"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
