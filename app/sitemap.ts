import { site } from "@/lib/content";

export default function sitemap() {
  return ["/", "/privacy"].map((path) => ({ url: site.url + path }));
}
