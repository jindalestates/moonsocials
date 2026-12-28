import { projects } from "@/lib/portfolio";
import ProjectCloud, { type CloudPhoto } from "./project-cloud";

// Twenty photos that hold up on their own: no phone mockups or boards.
const cloud: CloudPhoto[] = [
  ["shelter6", "/work/shots.jpg"],
  ["jahnavi", "/work/jahnavi.jpg"],
  ["designone", "/work/d1.jpg"],
  ["nomnom", "/work/laksa.jpg"],
  ["radiobar", "/reels/radiobar.jpg"],
  ["ems", "/work/ems.jpg"],
  ["bullion", "/work/bull2.jpg"],
  ["prabhuji", "/reels/prabhuji.jpg"],
  ["prerna", "/work/prerna.jpg"],
  ["nne", "/work/hotmessy.jpg"],
  ["ecomix", "/work/eco.jpg"],
  ["glenjourneys", "/work/years21.jpg"],
  ["mpower", "/work/mpowercase.jpg"],
  ["disney", "/work/missing.jpg"],
  ["hiranandani", "/work/hira.jpg"],
  ["glenwalk", "/reels/glenwalk.jpg"],
  ["sapna", "/reels/sapna2.jpg"],
  ["disney", "/work/snow.jpg"],
  ["ll", "/reels/ll.jpg"],
  ["shelter6", "/reels/s6-halloween.jpg"],
].map(([id, src]) => ({ id, src, name: projects.find((item) => item.id === id)!.name }));

/** Between Services and the reels. */
export default function SelectedWork() {
  return (
    <section id="selected-work" className="home-section home-selected-work gutter" aria-labelledby="more-work">
      <ProjectCloud photos={cloud} />
    </section>
  );
}
