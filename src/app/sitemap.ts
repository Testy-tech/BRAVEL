import type { MetadataRoute } from "next";

import { routes } from "@/config/site";
import { getSiteUrl } from "@/lib/supabase/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const entry = (path: string, priority: number, changeFrequency: "weekly" | "monthly" | "yearly") => ({
    url: `${siteUrl}${path === "/" ? "" : path}`,
    changeFrequency,
    priority,
  });
  return [
    entry(routes.home, 1, "weekly"),
    entry(routes.signUp, 0.6, "monthly"),
    entry(routes.signIn, 0.4, "monthly"),
    entry(routes.terms, 0.2, "yearly"),
    entry(routes.privacy, 0.2, "yearly"),
  ];
}
