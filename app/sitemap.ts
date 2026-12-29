import { site } from "@/lib/content";

export default function sitemap() {
  return ["/", "/contact", "/privacy"].map((path) => ({
    url: site.url + path,
  }));
}
