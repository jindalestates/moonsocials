import Image from "next/image";
import { ArrowUp, ArrowUpRight, Plus } from "lucide-react";
import {
  covers,
  founder,
  navigation,
  numberLabel,
  processSteps,
  projects,
  services,
  socials,
} from "@/lib/content";
import { Heading, Label, Wordmark } from "./type";

function Plate({
  src,
  alt,
  sizes,
}: {
  src: string;
  alt: string;
  sizes: string;
}) {
  return (
    <div className="plate">
      <Image src={src} alt={alt} sizes={sizes} fill />
    </div>
  );
}

const pillars = [
  {
    title: "Strategy",
    text: "What do people believe about your brand today, and what needs to change?",
    image: "/images/studio.webp",
  },
  {
    title: "Design",
    text: "An identity people recognise even when your logo is out of frame.",
    image: "/images/wind.webp",
  },
  {
    title: "Storytelling",
    text: "Reels, shoots and words composed for the channels you use.",
    image: "/images/bloom.webp",
  },
  {
    title: "Data",
    text: "We study the response and sharpen the next release.",
    image: "/images/lime.webp",
  },
];

export function About() {
  return (
    <section id="about" className="intro gutter">
      <Label>About Moon Socials</Label>
      <h2 className="statement reveal">
        We don’t do ordinary.{" "}
        <em>A brand lives in the details, and we sweat every one.</em>
      </h2>
      <p className="intro-note">
        The way a photo catches the light. The first three seconds of a reel.
        We bring strategy, design and storytelling together, then follow the
        data to see what turns a first impression into a customer.
      </p>
      <a className="text-link" href="#founder">
        Meet our founder <ArrowUpRight size={16} />
      </a>
      <ul className="pillars">
        {pillars.map((p, i) => (
          <li key={p.title} className="reveal">
            <Image
              src={p.image}
              alt=""
              fill
              sizes="(max-width:699px) 90vw, (max-width:959px) 45vw, 22vw"
            />
            <div>
              <span className="chip">{numberLabel(i + 1)}</span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className="facts">
        <div className="fact-ring reveal">
          <p>{numberLabel(services.length)}</p>
          <span>Services under one roof</span>
        </div>
        <div className="fact-card reveal">
          <p>{numberLabel(processSteps.length)}</p>
          <div>
            <h3>Steps from brief to launch</h3>
            <span>
              Discover, strategize, create and amplify, with you at every
              review.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Portfolio() {
  if (!projects.length) return null;
  return (
    <section id="work" className="portfolio gutter">
      <Label>Selected work</Label>
      <Heading>
        Making <em>waves.</em>
      </Heading>
      <div
        className="gallery"
        role="region"
        aria-label="Client projects"
        tabIndex={0}
      >
        {projects.map((p) => (
          <article key={p.title}>
            <Plate
              src={p.image}
              alt={p.alt}
              sizes="(max-width:699px) 82vw, 55vw"
            />
            <p className="kicker">
              {p.client} / {p.category} {p.year}
            </p>
            <h3>{p.title}</h3>
            <p>{p.overview}</p>
            {p.result && <p>{p.result}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

export function Services() {
  return (
    <section id="services" className="index gutter">
      <div className="index-intro">
        <Label>Our services</Label>
        <Heading>
          Serious about strategy. <em>Obsessed with creativity.</em>
        </Heading>
        <p className="body-copy">
          Six disciplines, one team. Open any service for the details.
        </p>
        <a className="nudge" href="#contact">
          <span>
            <strong>Not sure where to start?</strong>
            Tell us about your brand and we’ll suggest the right mix.
          </span>
          <span className="circle" aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
        </a>
      </div>
      <div className="index-list">
        {services.map((s, i) => (
          <details
            key={s.title}
            name="service"
            id={i === 0 ? "social-media-marketing" : undefined}
          >
            <summary>
              <span>{numberLabel(i + 1)}</span>
              <h3>{s.title}</h3>
              <i aria-hidden="true">
                <Plus strokeWidth={1.75} />
              </i>
            </summary>
            <p>{s.detail}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function Process() {
  return (
    <section className="method gutter" aria-labelledby="process">
      <div className="method-intro">
        <p className="label" id="process">
          Our process
        </p>
        <Heading>
          Quiet influence. <em>Loud impact.</em>
        </Heading>
        <p className="body-copy">
          The moon moves oceans from a distance. That’s the kind of influence we
          want for your brand. Here’s how we build it.
        </p>
      </div>
      <ol>
        {processSteps.map(([step, desc], i) => (
          <li key={step} className="reveal">
            <div className="step-top">
              <span className="phase" aria-hidden="true" />
              <span className="chip">
                {i + 1} of {processSteps.length}
              </span>
            </div>
            <h3>{step}</h3>
            <p>{desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Founder() {
  const initials = founder.name
    .split(" ")
    .map((w) => w[0])
    .join("");
  return (
    <section id="founder" className="profile gutter">
      <div className="profile-intro">
        <Label>Meet the founder</Label>
        <Heading>
          Chandni <em>Jindal</em>
        </Heading>
        <a href="#contact" className="text-link">
          Start a conversation <ArrowUpRight size={16} />
        </a>
      </div>
      <figure className="profile-card reveal">
        {founder.portrait && (
          <div className="profile-portrait">
            <Image
              src={founder.portrait}
              alt={founder.name}
              fill
              sizes="(max-width:699px) 88vw, 30vw"
            />
          </div>
        )}
        <blockquote>{founder.biography}</blockquote>
        <figcaption>
          <span className="avatar" aria-hidden="true">
            {initials}
          </span>
          <span>
            <strong>{founder.name}</strong>
            Founder, Moon Socials
          </span>
        </figcaption>
      </figure>
    </section>
  );
}

function SocialLinks() {
  return socials.map(({ url, label }) => (
    <a
      className="text-link"
      key={label}
      href={url}
      rel="noopener noreferrer"
      target="_blank"
    >
      {label}
      <ArrowUpRight size={18} />
    </a>
  ));
}

export function Social() {
  const studies = [
    { idx: 1, name: "Form" },
    { idx: 0, name: "Movement" },
    { idx: 2, name: "Texture" },
  ];
  return (
    <section className="social gutter">
      <div className="social-head">
        <div>
          <Label>Creative studies</Label>
          <Heading>
            The social <em>edit.</em>
          </Heading>
        </div>
        <div className="flex gap-6">
          <SocialLinks />
        </div>
      </div>
      <div
        className="studies"
        tabIndex={0}
        role="region"
        aria-label="Creative studies"
      >
        {studies.map(({ idx, name }, i) => (
          <figure key={idx} className="reveal">
            <Plate
              {...covers[idx]}
              sizes="(max-width:699px) 78vw, 32vw"
            />
            <figcaption>
              <span>{name}</span>
              <small>
                {i + 1} of {studies.length}
              </small>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Footer({ email }: { email?: string }) {
  return (
    <footer className="gutter">
      <div className="footer-top">
        <div className="footer-brand">
          <Wordmark />
          <p>A creative-first digital agency building brands that make waves.</p>
        </div>
        <nav aria-label="Footer">
          <div>
            <p>Site</p>
            {navigation.map(([id, label]) => (
              <a key={id} href={"#" + id}>
                {label}
              </a>
            ))}
          </div>
          <div>
            <p>Studio</p>
            {email && <a href={"mailto:" + email}>{email}</a>}
            <SocialLinks />
            <a href="/privacy">Privacy</a>
          </div>
        </nav>
      </div>
      <p className="footer-mark" aria-hidden="true">
        moonsocials
      </p>
      <div className="footer-row">
        <span>© {new Date().getFullYear()} Moon Socials</span>
        <a href="#home" className="text-link">
          Back to top <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
