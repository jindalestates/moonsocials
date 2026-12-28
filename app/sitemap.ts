import { site } from "@/lib/content";
import { projects } from "@/lib/portfolio";

export default function sitemap() {
  return ["/", "/contact", "/privacy", ...projects.map(({ id }) => `/work/${id}`)].map((path) => ({
    url: site.url + path,
  }));
}
