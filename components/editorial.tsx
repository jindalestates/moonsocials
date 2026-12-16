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

export function About() {
  return (
    <section id="about" className="spread gutter">
      <div>
        <Label>About Moon Socials</Label>
        <Heading>
          We don’t do <em>ordinary.</em>
        </Heading>
        <p className="body-copy">
          A brand lives in the details. The way a photo catches the light. The
          first three seconds of a reel. The words someone uses when they tell a
          friend about you.
        </p>
        <p className="body-copy">
          We bring strategy, design and storytelling together, then follow the
          data to see what turns that first impression into a customer.
        </p>
        <a className="text-link" href="#founder">
          Meet our founder <ArrowUpRight size={18} />
        </a>
      </div>
      <figure>
        <Plate
          src="/images/studio.webp"
          alt="A silver camera and photographic prints on a creative moodboard"
          sizes="(max-width:699px) 88vw, 36vw"
        />
        <figcaption>
          Studio notes <span>01 / Art direction</span>
        </figcaption>
      </figure>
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
      <Label>Our services</Label>
      <Heading>
        Serious about strategy.
        <br />
        <em>Obsessed with creativity.</em>
      </Heading>
      {services.map((s, i) => (
        <details
          key={s.title}
          name="service"
          id={i === 0 ? "social-media-marketing" : undefined}
        >
          <summary>
            <span>{numberLabel(i + 1)}</span>
            <h3>{s.title}</h3>
            <Plus aria-hidden="true" strokeWidth={1.25} />
          </summary>
          <p>{s.detail}</p>
        </details>
      ))}
    </section>
  );
}

export function Process() {
  return (
    <section className="method gutter" aria-labelledby="process">
      <div>
        <p className="label" id="process">
          Our process
        </p>
        <Heading>
          Quiet influence.
          <br />
          <em>Loud impact.</em>
        </Heading>
        <p className="body-copy">
          The moon moves oceans from a distance. That’s the kind of influence we
          want for your brand. Here’s how we build it.
        </p>
      </div>
      <ol>
        {processSteps.map(([step, desc], i) => (
          <li key={step}>
            <span className="phase" aria-hidden="true" />
            <div>
              <h3>
                <span>{numberLabel(i + 1)}</span>
                {step}
              </h3>
              <p>{desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Founder() {
  return (
    <section id="founder" className="profile gutter">
      <Label>Meet the founder</Label>
      <div className="profile-grid">
        <div>
          <Heading>
            Chandni
            <br />
            <em>Jindal</em>
          </Heading>
          <p className="body-copy">{founder.biography}</p>
          <a href="#contact" className="text-link">
            Start a conversation <ArrowUpRight size={18} />
          </a>
        </div>
        {founder.portrait ? (
          <Plate
            src={founder.portrait}
            alt={founder.name}
            sizes="(max-width:699px) 88vw, 36vw"
          />
        ) : (
          <svg className="monogram" viewBox="0 0 500 500" aria-hidden="true">
            <circle
              cx="250"
              cy="250"
              r="173"
              stroke="currentColor"
              strokeWidth="1.5"
              fill="none"
            />
            <ellipse
              cx="250"
              cy="250"
              rx="250"
              ry="47"
              stroke="currentColor"
              strokeWidth="1.5"
              fill="none"
              transform="rotate(-24 250 250)"
            />
            <path
              d="M405 120Q405 157 442 157Q405 157 405 194Q405 157 368 157Q405 157 405 120"
              fill="currentColor"
            />
            <text
              x="235"
              y="325"
              fontSize="243"
              textAnchor="middle"
              fontStyle="italic"
              fill="currentColor"
            >
              CJ
            </text>
          </svg>
        )}
      </div>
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
  return (
    <section className="social gutter">
      <Label>Moon Socials / Creative studies</Label>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <Heading>
          The social <em>edit.</em>
        </Heading>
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
        {[1, 0, 2].map((idx, i) => (
          <figure key={idx}>
            <Plate
              {...covers[idx]}
              sizes={
                idx === 1
                  ? "(max-width:699px) 71vw, 29vw"
                  : "(max-width:699px) 150vw, 65vw"
              }
            />
            <figcaption>
              0{i + 1} / {["Form", "Movement", "Texture"][i]}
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
      <div className="footer-row">
        <nav aria-label="Footer">
          {navigation.map(([id, label]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </nav>
        <a href="#home" className="text-link">
          Back to top <ArrowUp size={18} />
        </a>
      </div>
      <Wordmark />
      <div className="footer-row">
        <span>© {new Date().getFullYear()} Moon Socials</span>
        {email && <a href={"mailto:" + email}>{email}</a>}
        <SocialLinks />
        <a href="/privacy">Privacy</a>
      </div>
    </footer>
  );
}
