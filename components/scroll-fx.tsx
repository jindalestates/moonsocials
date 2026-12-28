"use client";

import { useEffect } from "react";
import { createReelLook } from "./reel-look";
import { createReelPaging } from "./reel-paging";

export default function ScrollFx() {
  useEffect(() => {
    const work = document.getElementById("work");
    if (!work) return;
    const stopPaging = createReelPaging(work);
    const stopLook = createReelLook(work);
    return () => {
      stopPaging();
      stopLook();
    };
  }, []);
  return null;
}
