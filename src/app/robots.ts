import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/constants";

// Only the production deployment is indexable — Vercel preview / *.vercel.app
// deployments would otherwise show up in Google as duplicates of the site.
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /login is linked from every page, so it stays crawlable — Google has
      // to be able to fetch it to see its noindex.
      disallow: ["/admin", "/client", "/auth", "/style-guide"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
