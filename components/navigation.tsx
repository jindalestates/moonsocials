"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import { contact, navigation, numberLabel } from "@/lib/content";
import { Action, Wordmark } from "./type";

export default function Navigation() {
  const menu = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  // The contact page is light, so the bar needs its dark backing there.
  const solid = path === "/contact";

  useEffect(() => {
    const desktop = matchMedia("(min-width: 960px)");
    const close = () => menu.current?.close();
    desktop.addEventListener("change", close);
    return () => {
      desktop.removeEventListener("change", close);
    };
  }, []);

  // Only Contact leads anywhere; the other tabs are shown but inactive.
  const items = navigation.map(([id, label], i) => {
    const content = (
      <>
        <small aria-hidden="true">{numberLabel(i + 1)}</small>
        <span>{label}</span>
      </>
    );
    if (id === "home")
      return (
        <Link
          key={id}
          href="/"
          aria-current={path === "/" ? "page" : undefined}
          onClick={() => menu.current?.close()}
        >
          {content}
        </Link>
      );
    return id === "contact" ? (
      <Link
        key={id}
        href="/contact"
        aria-current={path === "/contact" ? "page" : undefined}
        onClick={() => menu.current?.close()}
      >
        {content}
      </Link>
    ) : (
      <a key={id} aria-disabled="true" aria-current={id === "home" && path === "/" ? "page" : undefined}>
        {content}
      </a>
    );
  });
  return (
    <header className={"masthead gutter" + (solid ? " solid" : "")}>
      <Link href="/">
        <Wordmark />
        <span className="sr-only"> home</span>
      </Link>
      <nav aria-label="Main" className="main-links">
        {items}
      </nav>
      <div className="flex items-center gap-3">
        <Action href={"mailto:" + contact.email} className="header-action">
          Start a project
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
