"use client";

import { useEffect, useRef } from "react";
import { createMenuMoon } from "./menu-moon-globe";

/** The moon beside the menu, turning slowly while the menu is open. */
export default function MenuMoon({ turning }: { turning: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const globe = useRef<ReturnType<typeof createMenuMoon>>(null);

  useEffect(() => {
    // Nothing is loaded until the menu is first opened, or on small screens,
    // where the moon is hidden.
    if (turning && canvas.current!.clientWidth) globe.current ??= createMenuMoon(canvas.current!);
    globe.current?.turn(turning);
  }, [turning]);
  useEffect(() => () => {
    globe.current?.dispose();
    globe.current = null;
  }, []);

  return <canvas ref={canvas} className="menu-moon" aria-hidden="true" />;
}
