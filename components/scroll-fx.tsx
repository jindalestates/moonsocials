"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { createReelPaging } from "./reel-paging";
import "./scroll-fx.css";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#+*";
const DECODE_MS = 420;

/**
 * Scroll details in the spirit of igloo.inc:
 * - a HUD-style "scroll to discover" hint that fades as the journey starts;
 * - chapter labels that decode from random glyphs each time a chapter is
 *   revealed (the RGB-split dissolve on titles lives in scroll-fx.css).
 */
export default function ScrollFx() {
  const hint = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const main = document.getElementById("main")!;
    const running = new WeakMap<HTMLElement, number>();

    function decode(label: HTMLElement) {
      const text = (label.dataset.text ??= label.textContent ?? "");
      cancelAnimationFrame(running.get(label) ?? 0);
      if (reduced.matches) {
        label.textContent = text;
        return;
      }
      const start = performance.now();
      let shown = "";
      let previous = 0;
      const step = (now: number) => {
        const p = reduced.matches ? 1 : Math.min(1, (now - start) / DECODE_MS);
        if (p < 1 && now - previous < 42) {
          running.set(label, requestAnimationFrame(step));
          return;
        }
        previous = now;
        // Characters lock in from left to right; the rest keep flickering.
        const locked = Math.floor(p * p * (3 - 2 * p) * text.length);
        let next = "";
        for (let i = 0; i < text.length; i++) {
          const char = text[i];
          next += i < locked || !/[\p{L}\p{N}]/u.test(char)
            ? char
            : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }
        if (next !== shown) label.textContent = shown = next;
        if (p < 1) running.set(label, requestAnimationFrame(step));
        else running.delete(label);
      };
      running.set(label, requestAnimationFrame(step));
    }

    // Decode a chapter's labels whenever the journey reveals it.
    const reveals = new MutationObserver((records) => {
      for (const { target, oldValue } of records) {
        if (!(target instanceof HTMLElement) || target.hasAttribute("data-concealed") || oldValue === null) continue;
        for (const label of target.querySelectorAll<HTMLElement>(":scope .chapter-label:not(dialog *)")) {
          decode(label);
        }
      }
    });
    reveals.observe(main, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-concealed"],
      attributeOldValue: true,
    });

    // The hint fades out over the first part of a screen of scrolling.
    const fade = ScrollTrigger.create({
      start: 0,
      end: () => window.innerHeight * 0.18,
      onUpdate: (self) => {
        hint.current?.style.setProperty("--hint", String(1 - self.progress));
      },
    });

    const work = document.getElementById("work");
    const stopPaging = work ? createReelPaging(work) : () => {};

    return () => {
      stopPaging();
      reveals.disconnect();
      fade.kill();
      for (const label of main.querySelectorAll<HTMLElement>(".chapter-label[data-text]")) {
        cancelAnimationFrame(running.get(label) ?? 0);
        label.textContent = label.dataset.text!;
      }
    };
  }, []);

  return (
    <p className="scroll-hint" ref={hint} aria-hidden="true">
      <span>{"//"}</span> Scroll down to discover
    </p>
  );
}
