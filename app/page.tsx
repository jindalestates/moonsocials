import { headers } from "next/headers";
import { site, socials, founder } from "@/lib/content";
import Navigation from "@/components/navigation";
import Hero from "@/components/hero";
import {
  About,
  Portfolio,
  Services,
  Process,
  Founder,
  Social,
  Footer,
} from "@/components/editorial";
import Contact from "@/components/contact";
import { deliveryConfig } from "@/lib/config";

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
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const { publicEmail, enabled } = deliveryConfig();
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    description: site.description,
    founder: { "@type": "Person", name: founder.name },
    email: publicEmail,
    sameAs: socials.map((s) => s.url),
  };
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main">
        <Hero />
        <About />
        <Portfolio />
        <Services />
        <Process />
        <Founder />
        <Social />
        <Contact email={publicEmail} enabled={enabled} />
      </main>
      <Footer email={publicEmail} />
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
