import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export function Wordmark() {
  return (
    <span className="wordmark" aria-label="moonsocials" role="img">
      m
      <span className="orbit">
        oo
        <svg viewBox="0 0 80 45" aria-hidden="true">
          <path
            d="M10 32C-10 47 11 48 45 31S88 0 65 7"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          />
          <path d="M65 0Q65 7 73 7Q65 7 65 15Q65 7 57 7Q65 7 65 0" />
        </svg>
      </span>
      n<span>socials</span>
    </span>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <p className="label">{children}</p>;
}

export function Action({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} className={"action " + className}>
      <span className="well" aria-hidden="true">
        <ArrowUpRight />
      </span>
      {children}
    </a>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <h2 className="heading reveal">{children}</h2>;
}
