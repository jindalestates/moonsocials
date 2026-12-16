"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, MousePointer2, Plus, X } from "lucide-react";
import { covers, services, socialOffer } from "@/lib/content";
import { Action } from "./type";

function Orbit({ front = false }: { front?: boolean }) {
  return (
    <svg
      className={"moon-orbit " + (front ? "front" : "back")}
      viewBox="0 0 600 210"
      fill="none"
      aria-hidden="true"
    >
      <path
        stroke="currentColor"
        strokeWidth="1.35"
        d={front ? "M1 105a299 85 0 1 0 598 0" : "M1 105a299 85 0 1 1 598 0"}
      />
      {front && (
        <path
          fill="currentColor"
          d="M505 139Q506 167 531 167Q506 168 505 194Q504 168 479 167Q504 167 505 139"
        />
      )}
    </svg>
  );
}

function SocialArt() {
  return (
    <div className="social-art" aria-hidden="true">
      {[covers[2].src, covers[0].src, "/images/studio.webp", covers[1].src].map(
        (src, i) => (
          <div key={i} className="print">
            <Image
              src={src}
              alt=""
              fill
              sizes="(max-width: 760px) 30vw, 32vw"
              fetchPriority="low"
            />
          </div>
        ),
      )}
    </div>
  );
}

export default function Hero() {
  const [mode, setMode] = useState<"closed" | "hover" | "open">("closed");
  const [loaded, setLoaded] = useState(false);
  const revealed = mode !== "closed";
  const trigger = useRef<HTMLButtonElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!revealed) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (stage.current?.contains(document.activeElement))
          trigger.current?.focus({ preventScroll: true });
        setMode("closed");
      }
    };
    const outside = (e: Event) => {
      if (!stage.current?.contains(e.target as Node)) setMode("closed");
    };
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [revealed]);

  return (
    <section
      className="hero"
      id="home"
      aria-label="Moon Socials introduction"
      data-reveal={revealed}
    >
      <div className="horizon">
        <Image
          src="/images/night-lake.webp"
          alt=""
          fill
          preload
          fetchPriority="high"
          sizes="(max-width:760px) 195vw, 100vw"
          quality={85}
        />
      </div>
      <div className="stars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="hero-copy">
        <h1>
          <span className="sr-only">Moon Socials: </span>
          Brands that
          <br />
          <em>make waves.</em>
        </h1>
        <p>
          A creative-first digital agency for social media, branding,
          performance marketing and shoots, one story at a time.
        </p>
        <div className="hero-actions">
          <Action href="#contact">Let’s Make Waves</Action>
          <a className="text-link" href="#services">
            Our services
          </a>
        </div>
      </div>
      <a className="hero-card" href="#social-media-marketing">
        <span className="chip">Service 01</span>
        <span className="hero-card-title">{services[0].title}</span>
        <span className="hero-card-note">
          <span className="pointer-hint">Hover the moon to preview</span>
          <span className="touch-hint">Tap the moon to preview</span>
        </span>
      </a>
      <div
        ref={stage}
        className="lunar-stage"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse" && !revealed) {
            setLoaded(true);
            setMode("hover");
          }
        }}
        onPointerLeave={() => {
          if (
            mode === "hover" &&
            !stage.current?.contains(document.activeElement)
          )
            setMode("closed");
        }}
      >
        {loaded && <SocialArt />}
        <Orbit />
        <div className="moon-disc">
          <Image
            src="/images/moon.webp"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="(max-width:760px) 75vw, (max-aspect-ratio:1/1) 45vw, 36vw"
            className="cover"
          />
        </div>
        <Orbit front />
        <button
          className="moon-trigger js-only"
          ref={trigger}
          type="button"
          aria-label={
            mode === "open" ? "Close Social Media Marketing" : undefined
          }
          aria-expanded={revealed}
          aria-controls="social-preview"
          onClick={() => {
            setLoaded(true);
            setMode(mode === "open" ? "closed" : "open");
          }}
        >
          <span className="moon-hint">
            <span className="pointer-hint">
              <MousePointer2 size={16} fill="currentColor" />
              Hover to explore
            </span>
            <span className="touch-hint">
              <Plus size={17} />
              Tap to explore
            </span>
          </span>
          <span className="sr-only">
            {" "}
            Social Media Marketing. Press to{" "}
            {mode === "hover" ? "keep open" : "toggle"}.
          </span>
          {mode === "open" && (
            <span className="moon-close">
              <X size={21} />
            </span>
          )}
        </button>
        <div
          className="moon-preview"
          id="social-preview"
          inert={!revealed}
          aria-hidden={!revealed}
        >
          <h2>
            {services[0].title.replace(" Marketing", "")} <br />
            <em>Marketing</em>
          </h2>
          <p>{socialOffer}</p>
          <a
            className="text-link"
            href="#social-media-marketing"
            onClick={() => {
              const row = document.querySelector<HTMLDetailsElement>(
                "#social-media-marketing",
              );
              if (row) {
                row.open = true;
                row.querySelector("summary")?.focus({ preventScroll: true });
              }
              setMode("closed");
            }}
          >
            See what’s included <ArrowDown size={16} />
          </a>
        </div>
      </div>
      <p className="hero-wordmark" aria-hidden="true">
        moonsocials
      </p>
      <a className="circle scroll-cue" href="#about" aria-label="Scroll to explore">
        <ArrowDown size={20} strokeWidth={1.8} />
      </a>
    </section>
  );
}
