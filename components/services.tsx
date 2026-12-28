import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { services } from "@/lib/content";
import "./services.css";

type Card = {
  name: string;
  /** What the client gets, in one plain line. */
  promise: string;
  tone: "cream" | "violet" | "rose" | "paper" | "slate" | "black";
  work?: { id: string; client: string; image: string; proof: string };
  /** A photograph with nothing on it: no link, no caption. */
  picture?: string;
  /** The service in `services` whose deliverables are listed, when not this card's place in the order. */
  service?: string;
};

// In the order of `services`, which holds the full list of deliverables.
const cards: Card[] = [
  {
    name: "Social media",
    promise: "We plan it, make it, post it and talk to your audience every day.",
    tone: "cream",
    work: { id: "disney", client: "Disney", image: "/work/snow.jpg", proof: "54M+ reach for Snow White" },
  },
  {
    name: "Branding",
    promise: "A name, a look and a voice people know without seeing your logo.",
    tone: "violet",
    work: { id: "bullion", client: "Aspect Bullion", image: "/work/bull2.jpg", proof: "Identity built from scratch" },
  },
  {
    name: "Brand consulting",
    promise: "A clear position in your market, and a plan your team can use.",
    tone: "rose",
    work: { id: "zee", client: "Zee Ad World", image: "/work/zee.jpg", proof: "Go-to-market strategy" },
  },
  {
    name: "Performance",
    promise: "Paid campaigns tested until your money goes to what sells.",
    tone: "paper",
    work: { id: "ll", client: "Living Liquidz", image: "/work/jjj.jpg", proof: "37x return on ad spend" },
  },
  {
    name: "Photography & film",
    promise: "Shoots from moodboard to final cut, all handled in-house.",
    tone: "black",
    service: "Photography, Videography & Shoots",
    picture: "/work/shoot-camera.webp",
  },
];

/** Each service is a full card: everything it includes, beside real work.
    The cards stack over one another as the page scrolls. */
export default function Services() {
  return (
    <section id="services" className="chapter gutter" aria-labelledby="services-title">
      <h2 className="chapter-title" id="services-title">
        Our <em>services</em>
      </h2>
      <ul className="service-cards">
        {cards.map(({ name, promise, tone, work, picture, service }, i) => (
          <li key={name} data-tone={tone} style={{ "--i": i } as CSSProperties}>
            <div className="service-words">
              <h3>{name}</h3>
              <p>{promise}</p>
              <ul className="service-gets" aria-label={`Included in ${name}`}>
                {(services.find((s) => s.title === (service ?? services[i].title))?.includes ?? []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            {picture ? (
              <div className="service-work service-picture">
                <Image src={picture} alt="" fill sizes="(max-width: 760px) 88vw, 34vw" />
              </div>
            ) : work ? (
              <Link className="service-work" href={`/work/${work.id}`}>
                <Image src={work.image} alt="" fill sizes="(max-width: 760px) 88vw, 34vw" />
                <span>
                  <strong>{work.proof}</strong>
                  <small>{work.client} <ArrowUpRight size={16} aria-hidden="true" /></small>
                </span>
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
      <a href="#selected-work" className="work-link">
        See our work <ArrowDown size={16} aria-hidden="true" />
      </a>
    </section>
  );
}
