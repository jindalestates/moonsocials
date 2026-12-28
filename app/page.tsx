import { headers } from "next/headers";
import { contact, site, socials, founder } from "@/lib/content";
import Navigation from "@/components/navigation";
import Hero from "@/components/hero";
import Intro from "@/components/intro";
import SpaceBackground from "@/components/space-background";
import Services from "@/components/services";
import ClientWall from "@/components/client-wall";
import ReelSequence from "@/components/reel-sequence";
import { reelClients } from "@/lib/reel-clients";
import SelectedWork from "@/components/selected-work";
import HomeSections from "@/components/home-sections";
import SiteFooter from "@/components/site-footer";
import ScrollFx from "@/components/scroll-fx";
import { ArrowDown } from "lucide-react";
import "./journey.css";
import "./home-sections.css";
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
  preload("/bg/moon-atlas-preview.webp", { as: "image", fetchPriority: "high" });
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
      streetAddress: contact.street,
      addressLocality: contact.city,
      postalCode: contact.postcode,
      addressCountry: "IN",
    },
    sameAs: socials.filter((s) => s.label === "Instagram").map((s) => s.url),
  };
  return (
    <>
      <SpaceBackground />
      <Intro />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main" className="moon-journey">
        <div className="reel-universe" aria-hidden="true">
          <video
            src="/bg/space-zoom.mp4"
            poster="/bg/space-zoom-poster.jpg"
            muted
            loop
            playsInline
            preload="none"
            disablePictureInPicture
          />
        </div>
        <Hero />
        <section id="about" aria-labelledby="about-title" className="chapter gutter">
          <div className="about-copy">
            <h2 id="about-title" className="chapter-title">
              We’re <em>Moon Socials</em>
            </h2>
            <p className="about-text">
              We build brand identities and run social channels from our studio in Mumbai.
              Our founder, {founder.name}, shapes the strategy for every account.
              We write, design and shoot in-house.
            </p>
            <a className="chapter-link" href="#services">
              Explore services <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
        </section>
        <ClientWall />
        <Services />
        <SelectedWork />
        <ReelSequence clients={reelClients} />
        <HomeSections />
      </main>
      <SiteFooter />
      <ScrollFx />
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
