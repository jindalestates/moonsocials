"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Maximize2, Play, X } from "lucide-react";
import type { Piece } from "@/lib/portfolio";
import "./project-gallery.css";

type Props = {
  name: string;
  pieces: Piece[];
};

export default function ProjectGallery({ name, pieces }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const count = pieces.length;
  const selected = index === null ? null : pieces[index] ?? pieces[0];

  function open(event: MouseEvent<HTMLAnchorElement>, slide: number) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !dialog.current?.showModal) return;
    event.preventDefault();
    setIndex(slide);
    dialog.current.showModal();
  }

  function step(direction: number) {
    setIndex((current) => ((current ?? 0) + direction + count) % count);
  }

  // A pair of portraits, or one landscape if there are none.
  const portraits = pieces.filter((item) => !item.wide);
  const previews = portraits.length ? portraits.slice(0, 2) : pieces.slice(0, 1);

  return (
    <>
      <div className="gallery-peek">
        {previews.map((item) => (
          <a
            key={item.src}
            className={"piece" + (item.wide ? " piece-wide" : item.video ? " piece-video" : "")}
            href={item.video ?? item.src}
            onClick={(event) => open(event, pieces.indexOf(item))}
            aria-haspopup="dialog"
            aria-label={(item.video ? "Play " : "Enlarge ") + item.alt}
          >
            <Image
              fill
              loading="lazy"
              src={item.src}
              alt={item.alt}
              sizes="(max-width: 740px) 68px, 22vw"
            />
            <span className="piece-symbol" aria-hidden="true">
              {item.video ? <Play size={17} fill="currentColor" /> : <Maximize2 size={16} />}
            </span>
          </a>
        ))}
      </div>
      <a
          href={pieces[0].video ?? pieces[0].src}
          onClick={(event) => open(event, 0)}
          aria-haspopup="dialog"
          className="gallery-open"
        >
          {pieces.length > 1 ? `Gallery (${pieces.length})` : "View board"}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      <dialog
        className="project-viewer"
        aria-label={name + " gallery"}
        data-lenis-prevent=""
        ref={dialog}
        onClose={() => setIndex(null)}
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement) return;
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            step(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
      >
        <div className="viewer-heading">
          <span>{name}</span>
          <button type="button" aria-label="Close gallery" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </button>
        </div>
        {selected && (
          <div
            className="viewer-stage"
            onTouchStart={(event) => {
              if (event.target instanceof HTMLVideoElement) {
                touch.current = null;
                return;
              }
              const point = event.touches[0];
              touch.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
            }}
            onTouchCancel={() => { touch.current = null; }}
            onTouchEnd={(event) => {
              if (!touch.current) return;
              const dx = event.changedTouches[0].clientX - touch.current.x;
              const dy = event.changedTouches[0].clientY - touch.current.y;
              touch.current = null;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx > 0 ? -1 : 1);
            }}
          >
            {selected.video ? (
              <video
                key={selected.src}
                src={selected.video}
                poster={selected.src}
                aria-label={selected.alt}
                autoPlay
                controls
                muted
                playsInline
              />
            ) : (
              <Image key={selected.src} unoptimized src={selected.src} alt={selected.alt} fill loading="eager" />
            )}
          </div>
        )}
        <div className="viewer-caption">
          {count > 1 && (
            <button type="button" aria-label="Previous piece" onClick={() => step(-1)}>
              <ArrowLeft aria-hidden="true" />
            </button>
          )}
          <p aria-live="polite" aria-atomic="true">
            {count > 1 && <span>{(index ?? 0) + 1} / {count}</span>}
            {selected?.alt}
          </p>
          {count > 1 && (
            <button type="button" aria-label="Next piece" onClick={() => step(1)}>
              <ArrowRight aria-hidden="true" />
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
