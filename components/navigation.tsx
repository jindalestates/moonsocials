"use client";

import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { navigation, numberLabel } from "@/lib/content";
import { Action, Wordmark } from "./type";

export default function Navigation() {
  const menu = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState("home");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sections = navigation.map(([id]) => document.getElementById(id)!);
    const update = () => {
      setScrolled(window.scrollY > 42);
      const section = sections.findLast(
        (el) => el.getBoundingClientRect().top <= window.innerHeight * 0.35,
      );
      setActive(section?.id ?? "home");
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const desktop = matchMedia("(min-width: 960px)");
    const close = () => menu.current?.close();
    desktop.addEventListener("change", close);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      desktop.removeEventListener("change", close);
    };
  }, []);

  const items = navigation.map(([id, label], i) => (
    <a
      href={"#" + id}
      key={id}
      aria-current={active === id ? "location" : undefined}
      onClick={() => menu.current?.close()}
    >
      <small aria-hidden="true">{numberLabel(i + 1)}</small>
      {label}
    </a>
  ));
  return (
    <header className={"masthead gutter" + (scrolled ? " solid" : "")}>
      <a href="#home">
        <Wordmark />
        <span className="sr-only"> home</span>
      </a>
      <nav aria-label="Main" className="main-links">
        {items}
      </nav>
      <div className="flex items-center gap-3">
        <Action href="#contact" className="header-action">
          Let’s Talk
        </Action>
        <button
          type="button"
          className="menu-toggle js-only"
          aria-label="Open menu"
          aria-haspopup="dialog"
          aria-controls="menu"
          onClick={() => menu.current?.showModal()}
        >
          <Menu />
        </button>
      </div>
      <dialog id="menu" ref={menu} aria-label="Site menu">
        <div className="gutter dialog-bar">
          <Wordmark />
          <button
            type="button"
            className="menu-toggle"
            aria-label="Close menu"
            onClick={() => menu.current?.close()}
          >
            <X />
          </button>
        </div>
        <nav className="gutter" aria-label="Mobile">
          {items}
        </nav>
      </dialog>
    </header>
  );
}
