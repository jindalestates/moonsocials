"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import "./b2b.css";

/** Results and work as recorded in the portfolio; the lines are ours. */
const clients = [
  {
    id: "ansapack",
    name: "Ansapack",
    field: "Packaging",
    line: "Factory-floor reels, sustainability stories and bold posts that explain what they make.",
    image: "/work/ansa-post.jpg",
    alt: "Ansapack post: We offer unique and diverse solutions for your problems",
    from: "0",
    to: "4K+",
    result: "LinkedIn followers in 10 months, zero ad spend",
  },
  {
    id: "aspectglobal",
    name: "Aspect Global",
    field: "Conglomerate",
    line: "Leadership, culture and festive films, bringing every business under one voice.",
    image: "/work/ag.jpg",
    alt: "Aspect Global post: 2,000+ minds",
    whole: true,
    from: "3K",
    to: "12K",
    result: "followers",
  },
  {
    id: "ecomix",
    name: "Ecomix",
    field: "Concrete",
    line: "Plant and process reels, milestones and explainers like Ready Mix Concrete 101.",
    image: "/work/eco.jpg",
    alt: "Ecomix post: Cementing the strength that builds India",
    from: "1K",
    to: "5K",
    result: "Instagram followers",
  },
  {
    id: "zee",
    name: "Zee Ad World",
    field: "Media & ad sales",
    line: "A go-to-market story for Zee’s ad sales arm, with a focus on LinkedIn.",
    image: "/work/zee.jpg",
    alt: "Slides from the Zee go-to-market presentation",
    from: "",
    to: "GTM",
    result: "deck, narrative and LinkedIn strategy",
  },
];

/** LinkedIn & B2B: pick a client and their post comes to the front of the
    stack, with the result it earned. */
export default function B2B() {
  const [active, setActive] = useState(0);
  const client = clients[active];

  return (
    <section id="b2b" className="b2b gutter" aria-labelledby="b2b-title">
      <div className="b2b-words">
        <h2 id="b2b-title">LinkedIn <em>&amp; B2B</em></h2>
        <p className="b2b-pitch">
          We turn <strong>manufacturers, conglomerates, industrial brands, and finance and fintech
          companies</strong> into names decision-makers follow, with content that explains what you
          make, shows who makes it and proves why it matters.
        </p>
        <div className="b2b-result" aria-live="polite" aria-atomic="true">
          <p key={client.id}>
            <strong>
              {client.from && <>{client.from}<span className="sr-only"> to </span><i aria-hidden="true" /></>}
              {client.to}
            </strong>
            <span><b>{client.name}</b> · {client.result}</span>
          </p>
        </div>
        <div className="b2b-clients" role="group" aria-label="Choose a client">
          {clients.map(({ id, name }, i) => (
            <button key={id} type="button" aria-pressed={i === active} onClick={() => setActive(i)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="b2b-stack">
        {clients.map(({ id, name, field, line, image, alt, whole }, i) => {
          const depth = (i - active + clients.length) % clients.length;
          return (
            <article
              key={id}
              className="b2b-post"
              data-front={depth === 0 || undefined}
              style={{ "--depth": depth } as CSSProperties}
              inert={depth > 0}
            >
              <header>
                <div>
                  <h3>{name}</h3>
                  <span>{field}</span>
                </div>
              </header>
              <p>{line}</p>
              <div className="b2b-image" data-whole={whole}>
                <Image src={image} alt={alt} fill sizes="(max-width: 860px) 88vw, 40vw" />
              </div>
            </article>
          );
        })}
        <p className="b2b-made" aria-hidden="true">Made by Moon Socials</p>
      </div>
    </section>
  );
}
