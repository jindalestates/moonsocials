"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Mail, Menu, Phone, X } from "lucide-react";
import { contact, navigation } from "@/lib/content";
import { InstagramIcon, LinkedInIcon } from "./brand-icons";
import MenuMoon from "./menu-moon";
import { Action, Wordmark } from "./type";
import "./menu.css";

export default function Navigation() {
  const menu = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => menu.current?.close();

  // The page behind must not scroll with the wheel while the menu is open.
  useEffect(() => {
    const dialog = menu.current!;
    const hold = (event: WheelEvent) => {
      if (dialog.scrollHeight <= dialog.clientHeight) event.preventDefault();
    };
    dialog.addEventListener("wheel", hold, { passive: false });
    return () => dialog.removeEventListener("wheel", hold);
  }, []);

  return (
    <header className="masthead gutter">
      <Link href="/#main" aria-label="Moon Socials home">
        <Wordmark />
      </Link>
      <div className="flex items-center gap-3">
        {path === "/" ? (
          <a href="#selected-work" className="header-work">Our work</a>
        ) : (
          <Link href="/#selected-work" className="header-work">Our work</Link>
        )}
        {path !== "/contact" && <Action href="/contact" className="header-action">Contact us</Action>}
        <button
          type="button"
          className="menu-toggle js-only"
          aria-label="Open menu"
          aria-haspopup="dialog"
          aria-controls="menu"
          onClick={() => {
            setOpen(true);
            menu.current?.showModal();
          }}
        >
          <Menu />
        </button>
      </div>
      <dialog id="menu" ref={menu} aria-label="Site menu" data-lenis-prevent="" onClose={() => setOpen(false)}>
        <div className="gutter dialog-bar">
          <Wordmark />
          <button type="button" className="menu-toggle" aria-label="Close menu" onClick={close}>
            <X />
          </button>
        </div>
        <div className="menu-body gutter">
          <nav aria-label="Site">
            {navigation.map(({ id, label, href }, i) => {
              const props = {
                href,
                "aria-current": path === href ? ("page" as const) : undefined,
                style: { "--i": i } as CSSProperties,
                onClick: close,
              };
              // Use native fragment navigation to keep the same moon mounted.
              return href.includes("#") ? (
                <a key={id} {...props}><span>{label}</span></a>
              ) : (
                <Link key={id} {...props}><span>{label}</span></Link>
              );
            })}
          </nav>
          <MenuMoon turning={open} />
        </div>
        <div className="menu-end gutter">
          <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer"><Phone size={18} aria-hidden="true" />{contact.phone}</a>
          <a href={"mailto:" + contact.email}><Mail size={18} aria-hidden="true" />{contact.email}</a>
          <a href={contact.instagram} target="_blank" rel="noopener noreferrer"><InstagramIcon size={18} />{contact.instagramHandle}</a>
          <a href={contact.linkedin} target="_blank" rel="noopener noreferrer"><LinkedInIcon size={18} />LinkedIn</a>
        </div>
      </dialog>
    </header>
  );
}
