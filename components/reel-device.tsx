import type { ReactNode } from "react";
import "./reel-device.css";

// Local, static frame for the reel player while the licensed registry is unavailable.
type FrameProps = {
  children: ReactNode;
  image: string;
  finish: "titanium";
  width: number;
  rotateX: number;
  drag: false;
  interactive: false;
  intro: false;
  paused: true;
};

export default function ReelDevice({ width, rotateX, children, finish }: FrameProps) {
  return (
    <div
      className="reel-device"
      data-finish={finish}
      style={{ width, transform: `perspective(1200px) rotateX(${rotateX}deg)` }}
    >
      <span className="device-buttons" aria-hidden="true" />
      <div className="device-display">{children}</div>
    </div>
  );
}
