import { ArrowUpRight } from "lucide-react";
import { contact } from "@/lib/content";
import Navigation from "@/components/navigation";
import { MoonMark } from "@/components/type";

export const metadata = {
  title: "Contact",
  description: "Email, WhatsApp or message Moon Socials on Instagram.",
  alternates: { canonical: "/contact" },
};

const links = [
  { label: "Email", href: "mailto:" + contact.email, text: contact.email },
  { label: "WhatsApp", href: contact.whatsapp, text: contact.phone },
  { label: "Instagram", href: contact.instagram, text: contact.instagramHandle },
];

export default function Contact() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navigation />
      <main id="main" className="cta">
        <div className="cta-inner gutter">
          <h1 className="cta-title">
            Make your brand <em>rise.</em>
          </h1>
          <ul className="cta-links">
            {links.map(({ label, href, text }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(href.startsWith("http") && {
                    target: "_blank",
                    rel: "noopener noreferrer",
                  })}
                >
                  <span>{label}</span>
                  {text}
                  <ArrowUpRight aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <div className="cta-foot">
            <MoonMark />
            <span>
              © {new Date().getFullYear()} Moon Socials · {contact.location}
            </span>
            <a href="/privacy">Privacy</a>
          </div>
        </div>
      </main>
    </>
  );
}
