import { beforeAfter, cases, featured, reels, type Case } from "./content.ts";

export type Piece = {
  src: string;
  alt: string;
  video?: string;
  wide?: boolean;
  caption?: string;
};

export type BoardDetail = [label: string, x: number, y: number, width: number, height: number];

export type Project = {
  id: string;
  name: string;
  category: Case["category"];
  description: string;
  approach?: string;
  services: string[];
  results: [string, string][];
  pieces: Piece[];
  cover: Piece;
  details?: BoardDetail[];
};

function image(file: string, alt: string, wide = false): Piece {
  return { src: "/work/" + file + ".jpg", alt, wide };
}

function films(name: string): Piece[] {
  return reels.filter((reel) => reel.brand === name).map((reel) => ({
    src: `/reels/${reel.slug}.jpg`,
    video: `/reels/${reel.slug}.mp4`,
    alt: reel.title,
  }));
}

const features: Record<string, { category: Case["category"]; extras: Piece[] }> = {
  disney: {
    category: "Entertainment",
    extras: [
      image("elio", "Elio cinema bookings poster"),
      image("magical", "Snow White campaign artwork"),
      image("disneyboard", "Snow White release posts and review quotes", true),
    ],
  },
  shelter6: {
    category: "Alcobev",
    extras: [image("s6board", "Shelter 6 launch and nightlife campaign", true)],
  },
  nne: {
    category: "Food & hospitality",
    extras: [image("nneboard", "Nom Nom Express launch feed and food photography", true)],
  },
};

const campaigns: Project[] = featured.map((story) => {
  // The reel library also contains films beyond the original case study.
  const [lead, ...rest] = films(story.name);
  const stills = story.media.filter((piece) => piece.type === "image");
  const { category, extras } = features[story.id];
  return {
    id: story.id,
    name: story.name,
    category,
    description: story.background,
    approach: story.solution,
    services: story.did,
    results: story.results,
    pieces: [lead, ...stills.slice(0, 2), ...rest, ...stills.slice(2), ...extras],
    cover: stills[0],
  };
});

function comparison(id: string): Piece[] {
  return ["Before", "After"].map((caption) => ({
    ...image(`ba-${id}-${caption.toLowerCase()}`, caption + " the feed redesign", true),
    caption,
  }));
}

const extras: Record<string, Piece[]> = {
  ll: comparison("ll"),
  mpower: [image("mpower", "MPower Minds event photography")],
  bullion: [image("bull", "Aspect Bullion stationery and brand applications", true)],
};

// These clients supplied a single 1200 × 675 presentation board each.
// Inspect regions of the original, without counting them as extra projects.
const boardDetails: Record<string, BoardDetail[]> = {
  iskcon: [
    ["Mango festival reel artwork", 58, 14, 368, 661],
    ["Instagram profile", 432, 22, 328, 608],
    ["Social feed", 764, 0, 374, 646],
  ],
  bindu: [
    ["Treatment explainers", 198, 128, 570, 547],
    ["Sunscreen advice and skincare posts", 628, 0, 572, 548],
  ],
  mansionz: [
    ["Product posts", 0, 0, 656, 675],
    ["Launch grid", 665, 126, 414, 414],
  ],
  zee: [
    ["Viewing habits", 111, 147, 310, 196],
    ["Entertainment platform", 450, 147, 308, 196],
    ["Audience profiles", 782, 147, 310, 196],
    ["Premium viewing", 114, 375, 308, 192],
    ["Programming genres", 445, 381, 315, 191],
    ["Audience insights", 782, 375, 307, 192],
  ],
  maison: [
    ["Logo design", 767, 80, 214, 240],
    ["Cards and stationery", 140, 54, 620, 538],
    ["Business cards", 764, 321, 293, 242],
  ],
};

const festive = reels.find((reel) => reel.slug === "gj-diwali")!;
const stories: Project[] = cases.map((story) => {
  const board = story.board && {
    src: story.board,
    alt: story.name + " campaign overview",
    wide: !["ffl", "radhanath"].includes(story.id),
  };
  const cover = {
    src: story.image,
    alt: story.name + " " + story.did[0].toLowerCase(),
    wide: !["sapna", "ll", "glenjourneys", "nomnom"].includes(story.id),
  };
  const videos = films(story.name);
  return {
    id: story.id,
    name: story.name,
    category: story.category,
    description: story.description,
    services: story.did,
    results: story.id === "glenjourneys" ? [[festive.stat, festive.label]] : story.stats,
    details: boardDetails[story.id],
    pieces: [...videos, cover, ...(extras[story.id] ?? []), ...(board ? [board] : [])],
    cover: ["glenwalk", "prabhuji", "radiobar"].includes(story.id) ? videos[0] : cover,
  };
});

// Living Liquidz already has its own campaign, with the comparison included.
const redesigns: Project[] = beforeAfter.filter(({ id }) => id !== "ll").map((item) => {
  const pieces = comparison(item.id);
  return {
    id: item.id,
    name: item.name,
    category: item.id === "nj" ? "Luxury & lifestyle" : "Food & hospitality",
    description: item.text,
    results: item.stats,
    services: ["Social media", "Art direction"],
    pieces,
    cover: pieces[1],
  };
});

const pastry = image("ems", "Em’s illustrated coffee and pastry posts");
const ems: Project = {
  id: "ems",
  name: "Em’s",
  category: "Food & hospitality",
  description: "We paired pastry photography with hand-drawn illustrations for Em’s social feed. The bakery also picked up coverage from Curly Tales and Mumbai Foodie.",
  services: ["Social media", "Blogger outreach"],
  results: [["8M+", "views on one reel"], ["18K", "organic followers in six months"]],
  pieces: [pastry, image("emsboard", "Em’s social posts, reel and campaign results", true)],
  cover: pastry,
};

// Lead with different kinds of work, then keep related sectors together.
const opening = ["disney", "nne", "shelter6", "sapna", "hiranandani", "glenjourneys", "ems", "glenwalk", "designone", "ll", "prabhuji", "radiobar"];
const all = [...campaigns, ...stories, ...redesigns, ems];
export const projects = [
  ...opening.map((id) => all.find((project) => project.id === id)!),
  ...all.filter((project) => !opening.includes(project.id)),
];
