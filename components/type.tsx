import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

/** The Moon Socials logotype: thin M and N with two interlocking crescent O’s. */
export function MoonMark({ className = "" }: { className?: string }) {
  return (
    <svg
      className={"moon-mark " + className}
      viewBox="0 0 364 102"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 94V9l40 85 40-85v85" />
        <path d="M294 94V9l62 85V9" />
        <circle cx="150" cy="51" r="43" strokeWidth="2.6" />
        <circle cx="232" cy="51" r="43" strokeWidth="2.6" />
      </g>
      <g fill="currentColor" fillRule="evenodd">
        <path d="M107 51a43 43 0 1 0 86 0a43 43 0 1 0-86 0ZM112.4 48.6a40 40 0 1 0 80 0a40 40 0 1 0-80 0Z" />
        <path d="M189 51a43 43 0 1 0 86 0a43 43 0 1 0-86 0ZM189.6 48.6a40 40 0 1 0 80 0a40 40 0 1 0-80 0Z" />
      </g>
    </svg>
  );
}

/** "SOCIALS" drawn in the same thin line and crescent-O style as the MOON mark. */
export function SocialsMark({ className = "" }: { className?: string }) {
  const s = "C45 14 37 8 26 8C14 8 6 15 6 26C6 39 16 43 27 47C39 51 49 56 49 70C49 84 39 94 26 94C14 94 6 87 3 77";
  return (
    <svg
      className={"socials-mark " + className}
      viewBox="0 0 500 102"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round">
        <path d={"M48 24" + s} />
        <circle cx="115" cy="51" r="43" strokeWidth="2.6" />
        <path d="M249.4 20.6A43 43 0 1 0 249.4 81.4" />
        <path d="M270 9v85" />
        <path d="M290 94l36-85 36 85M303 64h46" />
        <path d="M382 9v85h44" />
        <path d={"M492 24" + s.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${Number(x) + 444} ${y}`)} />
      </g>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M72 51a43 43 0 1 0 86 0a43 43 0 1 0-86 0ZM77.4 48.6a40 40 0 1 0 80 0a40 40 0 1 0-80 0Z"
      />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark" role="img" aria-label="Moon Socials">
      <MoonMark />
      <span aria-hidden="true">Socials</span>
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
