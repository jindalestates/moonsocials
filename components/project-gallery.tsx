"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { ArrowLeft, ArrowRight, Maximize2, Play, X } from "lucide-react";
import type { BoardDetail, Piece } from "@/lib/portfolio";
import "./project-gallery.css";

type Props = {
  name: string;
  pieces: Piece[];
  compact?: boolean;
  details?: BoardDetail[];
};

// A portrait can share a row with the next piece. Boards at the
// start of a row get its full width so the text remains legible.
function arrange(pieces: Piece[]) {
  const rows: Piece[][] = [];
  for (const item of pieces) {
    const last = rows.at(-1);
    if (last?.length === 1 && !last[0].wide) last.push(item);
    else rows.push([item]);
  }
  return rows;
}

function BoardView({ src, detail }: { src: string; detail: BoardDetail }) {
  const [label, x, y, width, height] = detail;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label}
      className="board-view"
      style={{ maxWidth: width * 1.6 }}
    >
      <svg width={width} height={height} overflow="hidden">
        <image href={src} width="1200" height="675" x={-x} y={-y} />
      </svg>
    </svg>
  );
}

export default function ProjectGallery({ name, pieces, compact, details = [] }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const count = pieces.length + details.length;
  const selected = index === null ? null : pieces[index] ?? pieces[0];
  const detail = index === null ? null : details[index - pieces.length];

  function open(event: MouseEvent<HTMLAnchorElement>, slide: number) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !dialog.current?.showModal) return;
    event.preventDefault();
    setIndex(slide);
    dialog.current.showModal();
  }

  function step(direction: number) {
    setIndex((current) => ((current ?? 0) + direction + count) % count);
  }

  // Keep type-heavy presentation boards at their original proportions. On
  // the homepage, show a pair of portraits or one landscape if available.
  const portraits = pieces.filter((item) => !item.wide);
  const previews = compact ? [portraits.length ? portraits.slice(0, 2) : pieces.slice(0, 1)] : arrange(pieces);

  return (
    <>
      {previews.map((row, position) => (
        <div key={row[0].src} className={compact ? "gallery-peek" : "project-gallery"}>
          {!compact && row[0].caption && <p className="comparison-label">{row[0].caption}</p>}
          {row.map((item) => (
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
                loading={!compact && position === 0 ? "eager" : "lazy"}
                src={item.src}
                alt={item.alt}
                sizes={compact ? "(max-width: 740px) 68px, 22vw" : "(max-width: 740px) 90vw, 44vw"}
              />
              <span className="piece-symbol" aria-hidden="true">
                {item.video ? <Play size={17} fill="currentColor" /> : <Maximize2 size={16} />}
              </span>
            </a>
          ))}
        </div>
      ))}
      {details.length > 0 && (
        <div className="board-details js-only">
          {details.map(([label], i) => (
            <a key={label} href={pieces[0].src} aria-haspopup="dialog" onClick={(event) => open(event, i + pieces.length)}>
              {label} <Maximize2 size={15} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
      {compact && (
        <a
          href={pieces[0].video ?? pieces[0].src}
          onClick={(event) => open(event, 0)}
          aria-haspopup="dialog"
          className="gallery-open"
        >
          {pieces.length > 1 ? `Gallery (${pieces.length})` : "View board"}
          <ArrowRight size={17} aria-hidden="true" />
        </a>
      )}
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
            {detail ? (
              <BoardView src={selected.src} detail={detail} />
            ) : selected.video ? (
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
            {detail ? detail[0] : selected?.alt}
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
