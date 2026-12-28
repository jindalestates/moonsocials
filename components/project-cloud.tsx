"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown } from "lucide-react";
import { useEffect, useRef } from "react";
import { createPhotoCloud } from "./photo-cloud";
import "./project-cloud.css";

export type CloudPhoto = { id: string; name: string; src: string };

export default function ProjectCloud({ photos }: { photos: CloudPhoto[] }) {
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => createPhotoCloud(stage.current!), []);
  // Fetch the photos while Services is being read, so the spiral never forms
  // out of blank cards.
  useEffect(() => {
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      stage.current?.querySelectorAll("img").forEach((image) => { image.loading = "eager"; });
    }, { rootMargin: "500% 0px" });
    near.observe(stage.current!);
    return () => near.disconnect();
  }, []);

  return (
    <div className="project-cloud" ref={stage}>
      {/* Hovering folds the small "for" away: "We design that moment". */}
      <h2 id="more-work" className="project-cloud-title">
        <span>We design</span>{" "}
        <span><em><i>for</i></em> <b className="marker">that moment</b></span>
      </h2>
      <div className="project-cloud-space">
        <ul>
          {photos.map(({ id, name, src }) => (
            <li key={src}>
              <Link href={`/work/${id}`} prefetch={false} aria-label={name}>
                <Image src={src} alt="" fill sizes="(max-width: 720px) 180px, 330px" />
                <span aria-hidden="true">{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <a className="project-cloud-next" href="#work" aria-label="Continue to the reels">
        <ArrowDown size={15} aria-hidden="true" />
      </a>
    </div>
  );
}
