export const site = {
  name: "Moon Socials",
  url: "https://moonsocials.in",
  title: "Moon Socials — Creative Digital Agency",
  description:
    "Moon Socials builds brands through social media, strategy, design, performance marketing, SEO and photography. Founded by Chandni Jindal.",
};

export const covers = [
  {
    src: "/images/wind.webp",
    alt: "A black-and-white portrait of a model in windblown silk and sunglasses",
  },
  {
    src: "/images/lime.webp",
    alt: "A glossy lime bag held by a hand wearing a sculptural silver bangle",
  },
  {
    src: "/images/bloom.webp",
    alt: "A monochrome study of anthuriums catching the sunlight",
  },
];

export const socialOffer =
  "Content strategy, reels, community management and performance reports.";

export const services = [
  {
    title: "Social Media Marketing",
    detail:
      "We plan your content calendar, write and produce posts, and listen to your community. What people share, save and ask for shapes the next round.",
  },
  {
    title: "Branding",
    detail:
      "From a name and a tone of voice to type, colour and packaging, we build an identity people can recognise even when your logo is out of frame.",
  },
  {
    title: "Brand Consulting",
    detail:
      "We look at how your audience sees you, where competitors sit and what sets you apart. You leave with a clear position and a plan your team can use.",
  },
  {
    title: "Performance Marketing",
    detail:
      "We test paid campaigns against a goal you care about, like qualified enquiries or purchases, and move spend towards the creative and audiences that deliver.",
  },
  {
    title: "Search Engine Optimization",
    detail:
      "We research how customers search, fix technical barriers and shape useful content so the right people can find you when they’re ready to act.",
  },
  {
    title: "Photography, Videography & Shoots",
    detail:
      "We take a shoot from moodboard and shot list to art direction, capture and final edit, with stills and video composed for the channels you use.",
  },
];

export const processSteps = [
  [
    "Discover",
    "We listen to you and your audience. What do people believe about your brand today, and what needs to change?",
  ],
  [
    "Strategize",
    "We turn that gap into a creative direction, a channel plan and a way to measure progress.",
  ],
  [
    "Create",
    "We build the identity, write the stories and shoot the content that bring the idea to life.",
  ],
  [
    "Amplify",
    "We put the work in front of people, study the response and use what we learn to sharpen the next release.",
  ],
];

export type Project = {
  client: string;
  title: string;
  category: string;
  image: string;
  alt: string;
  overview: string;
  result?: string;
  year?: number;
};

// Populate only with approved Moon Socials projects.
export const projects: Project[] = [];
export const founder: { name: string; portrait?: string; biography: string } = {
  name: "Chandni Jindal",
  biography:
    "Chandni founded Moon Socials to bring creative direction and data-backed marketing to the same table. Her approach starts with a question. What should someone remember about your brand long after they’ve scrolled past?",
};

export const navigation = [
  ["home", "Home"],
  ["about", "About"],
  ...(projects.length ? [["work", "Work"]] : []),
  ["services", "Services"],
  ["founder", "Founder"],
  ["contact", "Contact"],
];

export const socials: { label: "Instagram" | "LinkedIn"; url: string }[] = [];
export const numberLabel = (n: number) => String(n).padStart(2, "0");
