"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export const smoothScroll: { lenis: Lenis | null } = { lenis: null };
export const reelEntry = {
  duration: 1.76,
  easing: (t: number) => (1 - Math.cos(Math.PI * t)) / 2,
};
/** A continuous flight, with enough time to read the turn between stops. */
export const reelMotion = {
  duration: 1.08,
  easing: (t: number) => (t * (2 - t)) ** 2,
};

/** One source of inertia. The camera reads the same scroll position as the page. */
export default function SmoothScroll() {
  const path = usePathname();

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        // GSAP's ticker drives Lenis, so the scroll position, ScrollTrigger
        // and the moon journey all update in the same frame.
        autoRaf: false,
        lerp: path === "/" ? 0.075 : 0.09,
        // Leave touch native. Keep wheel notches responsive while softening
        // the large deltas at the peak of a trackpad flick on the journey.
        virtualScroll(data) {
          if (path === "/" && data.event.type === "wheel") {
            const range = window.innerHeight * 0.55;
            data.deltaY = range * Math.tanh(0.86 * data.deltaY / range);
          }
          return true;
        },
        syncTouch: false,
        stopInertiaOnNavigate: true,
      });
      lenis.on("scroll", () => ScrollTrigger.update());
      const raf = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      smoothScroll.lenis = lenis;

      function sync() {
        if (document.hidden || document.documentElement.dataset.intro || document.querySelector("dialog[open]")) {
          lenis.stop();
        } else {
          lenis.start();
        }
      }

      // Preserve default keyboard, modified-click and cross-route navigation.
      function navigate(event: MouseEvent) {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey
          || event.altKey || event.shiftKey || !(event.target instanceof Element)) return;
        const link = event.target.closest<HTMLAnchorElement>("a[href]");
        if (!link || link.target || link.hasAttribute("download") || !link.hash
          || link.origin !== location.origin || link.pathname !== location.pathname
          || link.search !== location.search) return;
        // The Next reel link is reused when React swaps the active caption
        // halfway through the flight. Keep the destination that was clicked.
        const hash = link.hash;
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        lenis.reset();
        if (!event.detail || link.classList.contains("skip")) return;
        sync();
        if (lenis.isStopped) return;
        event.preventDefault();
        const screens = Math.abs(target.getBoundingClientRect().top) / window.innerHeight;
        const motion = target.matches(".reel-stop") ? reelMotion : reelEntry;
        const duration = target.matches("#work, .reel-stop") ? motion.duration : 1.54;
        lenis.scrollTo(target, {
          easing: motion.easing,
          duration: Math.min(3.4, duration * Math.sqrt(screens)),
          onComplete() {
            if (location.hash !== hash) history.pushState(null, "", hash);
            const needsFocus = !target.hasAttribute("tabindex");
            if (needsFocus) target.tabIndex = -1;
            target.focus({ preventScroll: true });
            if (needsFocus) target.removeAttribute("tabindex");
          },
        });
      }

      const reset = () => lenis.reset();
      const interrupt = (event: KeyboardEvent) => {
        if (!event.defaultPrevented && ["Home", "End", "Tab", "Escape", "PageUp", "PageDown", "ArrowUp", "ArrowDown", " "].includes(event.key)) reset();
      };
      const locks = new MutationObserver(sync);
      locks.observe(document.documentElement, { attributeFilter: ["data-intro", "open"], subtree: true });
      document.addEventListener("visibilitychange", sync);
      document.addEventListener("click", navigate);
      window.addEventListener("popstate", reset);
      window.addEventListener("keydown", interrupt);
      sync();
      return () => {
        locks.disconnect();
        document.removeEventListener("visibilitychange", sync);
        document.removeEventListener("click", navigate);
        window.removeEventListener("popstate", reset);
        window.removeEventListener("keydown", interrupt);
        gsap.ticker.remove(raf);
        if (smoothScroll.lenis === lenis) smoothScroll.lenis = null;
        lenis.destroy();
      };
    });
    return () => media.revert();
  }, [path]);

  return null;
}
