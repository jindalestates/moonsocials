import { reels } from "./content.ts";
import { projects } from "./portfolio.ts";
import { reelTour } from "./reel-tour.ts";

// Short captions keep the screen around the film quiet. The complete
// campaign and its results are on the client's own page.
const captions: Record<string, string> = {
  disney: "Three theatrical releases, from Snow White and Lilo & Stitch to Pixar’s Elio.",
  nne: "A launch across 51 Mumbai outlets, with a little help from Farah Khan.",
  glenwalk: "The new range of The Glenwalk, introduced by Sanjay Dutt.",
  ll: "Cold brews, warm cheers. A playful take on the drinks aisle.",
  sapna: "A close look at Sapna Singhania’s ruby and diamond earrings.",
  glenjourneys: "A Diwali film for Ajay Devgn’s single malt.",
};

export const reelClients = reelTour.map(({ slug }) => {
  const reel = reels.find((item) => item.slug === slug)!;
  const project = projects.find((item) => item.name === reel.brand)!;
  return {
    ...reel,
    id: project.id,
    caption: captions[project.id],
    pieces: project.pieces.filter((piece) => piece.video !== `/reels/${slug}.mp4`),
  };
});

export type ReelClient = (typeof reelClients)[number];
