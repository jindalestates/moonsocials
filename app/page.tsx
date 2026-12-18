import { headers } from "next/headers";
import { contact, site, socials, founder } from "@/lib/content";
import Navigation from "@/components/navigation";
import Hero from "@/components/hero";
import Intro from "@/components/intro";
import { preload } from "react-dom";

export const metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    url: "/",
    type: "website",
    title: site.title,
    description: site.description,
    siteName: site.name,
  },
  twitter: { card: "summary_large_image" },
};

export default async function Home() {
  preload("/bg/sky.webp", { as: "image", fetchPriority: "high" });
  preload("/bg/moon-atlas.webp", { as: "image", fetchPriority: "high" });
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    description: site.description,
    founder: { "@type": "Person", name: founder.name },
    email: contact.email,
    telephone: contact.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Mumbai",
      addressCountry: "IN",
    },
    sameAs: socials.filter((s) => s.label === "Instagram").map((s) => s.url),
  };
  return (
    <>
      <Intro />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main">
        <Hero />
      </main>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organization).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
