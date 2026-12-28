import Link from "next/link";
import { contact } from "@/lib/content";
import Navigation from "@/components/navigation";
import { deliveryConfig } from "@/lib/config";
import EnquiryForm from "@/components/enquiry-form";
import "./contact.css";

export const metadata = {
  title: "Contact us",
  description: "Tell Moon Socials about your next brand, social or content project.",
  alternates: { canonical: "/contact" },
};

const [mailbox, domain] = contact.email.split("@");
const external = { target: "_blank", rel: "noopener noreferrer" };

export default function Contact() {
  return (
    <div className="contact-page">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main" className="contact-opening gutter">
        <h1 className="contact-title">
          <span>Contact</span> <em className="marker">us</em>
        </h1>
        <p className="contact-description">Have a brief, a launch date or just a question? Send it over.</p>
        <EnquiryForm canDeliver={deliveryConfig().enabled} />
      </main>
      <footer className="contact-panel gutter">
        {/* Broad brush strokes paint the panel violet as it scrolls into view. */}
        <svg viewBox="0 0 1600 800" preserveAspectRatio="none" aria-hidden="true">
          <path pathLength="1" d="M-80 70C420 10 1120 20 1680 90C1180 150 420 170-90 270C480 240 1130 250 1690 330C1100 370 430 410-90 500C520 460 1160 480 1700 560C1130 610 460 640-90 740C520 700 1120 700 1700 770" />
        </svg>
        <ul className="contact-channels">
          <li className="contact-email">
            <em>Email</em>
            <a href={"mailto:" + contact.email}>{mailbox}@<wbr />{domain}</a>
          </li>
          <li>
            <em>WhatsApp</em>
            <a href={contact.whatsapp} {...external}>{contact.phone}</a>
          </li>
          <li>
            <em>Instagram</em>
            <a href={contact.instagram} {...external}>{contact.instagramHandle}</a>
          </li>
          <li>
            <em>LinkedIn</em>
            <a href={contact.linkedin} {...external}>Moon Socials</a>
          </li>
          <li>
            <em>Studio</em>
            <address>{contact.street}<br />{contact.city} {contact.postcode}</address>
          </li>
        </ul>
        <div className="contact-end">
          <span>Copyright © Moon Socials</span>
          <nav aria-label="Footer">
            <Link href="/#main">Home</Link>
            <Link href="/#selected-work">Work</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
