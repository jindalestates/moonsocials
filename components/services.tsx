"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Plus, X } from "lucide-react";
import { numberLabel, services } from "@/lib/content";

// Pair the capabilities on either side of the moon, in reading order.
const titles = ["Social media", "Branding", "Brand consulting", "Performance", "SEO", "Photography & film"];

export default function Services() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const service = services[selected];

  return (
    <section id="services" className="chapter gutter" aria-labelledby="services-title">
      <h2 className="chapter-title" id="services-title">
        Our <em>services.</em>
      </h2>
      <ul className="service-list">
        {services.map(({ title }, i) => (
          <li key={title}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => {
                setSelected(i);
                dialog.current!.showModal();
              }}
            >
              <span className="service-number" aria-hidden="true">{numberLabel(i + 1)}</span>
              {titles[i]}
              <span className="service-line" aria-hidden="true" />
              <Plus size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <a href="#work" className="work-link">
        Selected reels <ArrowDown size={16} aria-hidden="true" />
      </a>
      <dialog ref={dialog} className="service-detail" aria-labelledby="service-name" data-lenis-prevent="">
        <div className="service-bar">
          <p className="chapter-label">Service {numberLabel(selected + 1)}</p>
          <button type="button" className="circle" aria-label="Close service" onClick={() => dialog.current!.close()}>
            <X size={20} />
          </button>
        </div>
        <h3 id="service-name">{service.title}</h3>
        <p>{service.detail}</p>
        <ul>
          {service.includes.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <a className="chapter-link" href="/contact">
          Let’s collaborate <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </dialog>
    </section>
  );
}
