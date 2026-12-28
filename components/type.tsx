import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

/** The Moon Socials logo: MOON with two interlocking crescent moons, SOCIALS
    set small beneath. Drawn from the supplied artwork; takes the text colour. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 846 324" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M420.1 201.1A106.2 106.2 0 1 1 295.6 30.2A106.1 106.1 0 0 0 420.1 201.1ZM298.4 28.4A106.1 106.1 0 1 1 423.0 199.0A106.0 106.0 0 0 0 298.4 28.4ZM593.5 201.7A105.8 105.8 0 1 1 469.2 31.3A106.0 106.0 0 0 0 593.5 201.7ZM471.7 28.3A105.6 105.6 0 1 1 595.3 198.3A105.5 105.5 0 0 0 471.7 28.3Z" />
      <path d="M.5 19C.5 11 6.5 6 14.5 6C23 6 31 11 34 19L111 224.5L187.5 19C190.5 11 198.5 6 206.5 6C214.5 6 220.7 11 220.7 19V220.5a7.5 7.5 0 0 1-15 0V15L118.7 222C117 225.7 114.5 228 110.7 228C107 228 104.5 225.7 103 222L15.6 15V220.5a7.5 7.5 0 0 1-15 0ZM669.9 19C669.9 11 676 6 684 6C692.5 6 701 11 706 19L831 212V13.7a7.7 7.7 0 0 1 15.2 0V221C846.2 225.5 843.5 228 839.5 228C836 228 832.5 225.7 830 222L685 14.5V220.5a7.5 7.5 0 0 1-15.1 0Z" />
      <path d="M275.8 308.5a14.4 14.4 0 1 0 28.8 0a14.4 14.4 0 1 0-28.8 0ZM280.4 308.5a9.8 9.8 0 1 1 19.6 0a9.8 9.8 0 1 1-19.6 0ZM377.4 318.1A14.4 14.4 0 1 1 377.4 298.9L374.0 301.9A9.8 9.8 0 1 0 374.0 315.1ZM427.1 295H431.7V322.4H427.1ZM490.8 294.6H494.6L504.8 322.4H499.9L497.8 316.4H487.5L485.4 322.4H480.4ZM489 312.2H496.3L492.7 301.5ZM553 295H557.5V318.2H571.7V322.4H553ZM217.7 294.2C211.8 295.2 208.9 301.2 212.1 305.9C213.3 307.5 214.6 308.4 219.5 310.6C223 312.2 224.2 314 223.1 316.2C221.6 319.4 216.6 319.2 213.3 315.9C212 314.6 211.7 314.7 210.4 316C209.4 317.1 209.4 317.7 210.5 318.9C216.2 325.1 227 323.1 228.2 315.7C228.8 312.1 227.1 309.4 222.8 307.3C216.8 304.4 216 303.9 215.6 302.3C214.5 298.7 219.7 296.9 223.4 299.5C225.2 300.7 225.7 300.7 226.8 299.1C228.6 296.7 222.6 293.4 217.7 294.2M625.9 294.3C619.8 295.1 617 302.3 621 306.6C622.3 307.9 623.2 308.5 628.3 310.8C632 312.6 632.9 314.8 630.9 317.1C628.8 319.3 624.7 318.9 621.7 316C620.3 314.7 619.9 314.7 618.5 316.2C616.4 318.5 622.1 322.6 627.3 322.6C635 322.5 639.4 315.3 635 310C634 308.8 633 308.2 628.4 306C624.6 304.2 623.9 303.4 623.8 301.6C623.8 298.2 628.6 297.1 632 299.7C633.5 300.8 634.3 300.6 635.4 298.8C636.8 296.5 630.7 293.6 625.9 294.3" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark" role="img" aria-label="Moon Socials">
      <Logo />
    </span>
  );
}

export function Label({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p className="label" id={id}>
      {children}
    </p>
  );
}

export function Action({
  href,
  children,
  className = "",
  cursor,
}: {
  href: string;
  children: ReactNode;
  className?: string;
  cursor?: string;
}) {
  return (
    <a href={href} className={"action " + className} data-magnetic data-cursor={cursor}>
      <span>{children}</span>
      <ArrowUpRight aria-hidden="true" />
    </a>
  );
}

/** Section heading in two tones: the lead in full colour, the rest muted. */
export function Heading({
  lead,
  rest,
  id,
  as: Tag = "h2",
  className = "",
}: {
  lead: ReactNode;
  rest?: ReactNode;
  id?: string;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Tag className={"heading " + className} id={id}>
      {lead}
      {rest && (
        <>
          {" "}
          <span className="muted">{rest}</span>
        </>
      )}
    </Tag>
  );
}
