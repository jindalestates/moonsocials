import type { MetadataRoute } from "next";
import { site } from "@/lib/content";
import { indexable } from "@/lib/indexing";

export default function robots(): MetadataRoute.Robots {
  return indexable
    ? {
        rules: { userAgent: "*", allow: "/", disallow: "/api/" },
        sitemap: site.url + "/sitemap.xml",
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
