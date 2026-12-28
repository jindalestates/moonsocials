import Link from "next/link";
import { contact } from "@/lib/content";
import { Wordmark } from "./type";

export default function SiteFooter() {
  return (
    <footer className="site-footer gutter">
      <Link href="/#main" aria-label="Moon Socials home"><Wordmark /></Link>
      <address>{contact.street}<br />{contact.city} {contact.postcode}</address>
      <nav aria-label="Footer">
        <Link href="/#selected-work">Work</Link>
        <Link href="/contact">Contact us</Link>
        <a href={contact.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
        <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <Link href="/privacy">Privacy</Link>
      </nav>
      <p>Copyright © Moon Socials</p>
    </footer>
  );
}
