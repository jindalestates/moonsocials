export const site = {
  name: "Moon Socials",
  url: "https://moonsocials.in",
  title: "Moon Socials — Social media & branding agency, Mumbai",
  description:
    "Moon Socials is a founder-led branding and social media agency in Mumbai. Strategy, content, production and performance for 250+ brands, from Disney to Shelter 6.",
};

export const contact = {
  email: "chandni@moonsocials.in",
  phone: "+91 96192 20522",
  whatsapp: "https://wa.me/919619220522",
  instagram: "https://www.instagram.com/moonsocials.in/",
  instagramHandle: "@moonsocials.in",
  linkedin: "https://www.linkedin.com/company/moon-socials/",
  street: "Office number 3, first floor, Kailas Nagar Building, Tardeo Road",
  city: "Mumbai",
  postcode: "400007",
};

export const stats = [
  { value: "250+", label: "Brands served" },
  { value: "8 yrs", label: "Building on social" },
  { value: "28M+", label: "Views on our viral reels" },
  { value: "37x", label: "Best return on ad spend" },
];

/** Reels with the result each one is known for. Files live in public/reels. */
export type Reel = {
  slug: string;
  brand: string;
  title: string;
  stat: string;
  label: string;
};

export const reels: Reel[] = [
  { slug: "disney-snow", brand: "Disney", title: "Snow White: in cinemas now", stat: "54M+", label: "reach for live-action Snow White" },
  { slug: "prabhuji", brand: "Prabhuji Nityanand", title: "Top-performing reel", stat: "15.7M+", label: "views on one creator’s page" },
  { slug: "nne-farah", brand: "Nom Nom Express", title: "Nom Nom Express × Farah Khan", stat: "1.2M", label: "organic views on one reel" },
  { slug: "glenwalk", brand: "The Glenwalk", title: "New variants launch", stat: "1M", label: "views on a launch reel" },
  { slug: "ll", brand: "Living Liquidz", title: "Cold brews, warm cheers", stat: "37x", label: "return on ad spend" },
  { slug: "sapna2", brand: "Sapna Singhania", title: "Ruby & diamond earrings", stat: "10x", label: "sales, organically" },
  { slug: "disney-stitch2", brand: "Disney", title: "Lilo & Stitch: Stitch just got papped", stat: "278K+", label: "engagements across releases" },
  { slug: "gj-diwali", brand: "GlenJourneys", title: "Diwali campaign", stat: "60K", label: "views on a festive film" },
  { slug: "radiobar", brand: "Radio Bar", title: "Bangalore launch reel", stat: "55K+", label: "views in launch week" },
  { slug: "designone-5", brand: "Design One", title: "Festive: 10 days to go", stat: "72K+", label: "Instagram followers, 9 years in" },
  { slug: "s6-halloween", brand: "Shelter 6", title: "Halloween reel", stat: "5.4K+", label: "followers on a brand-new handle" },
  { slug: "ansa1", brand: "Ansapack", title: "Global reach", stat: "0 → 4K+", label: "LinkedIn followers, no ads" },
];

export const clients = [
  "Disney", "JioHotstar", "L’Oréal", "Zee", "NCPA", "Hiranandani", "Living Liquidz",
  "Aditya Birla Education Trust", "Shelter 6", "GlenJourneys", "The Glenwalk", "Mansionz",
  "Radio Bar", "Nom Nom", "Nom Nom Express", "Em’s", "Sapna Singhania", "Bespoke Home Jewels",
  "Shrihari Diagems", "Design One", "Maison", "Estella", "Aspect Hospitality", "Aspect Bullion",
  "ISKCON Chowpatty", "Radhanath Swami", "Jahnavi Harrison", "Dr. Bindu Sthalekar",
  "Fitskin Studio", "MPower", "Sahachari Foundation", "Group Satellite", "Aarambh", "Ansapack",
  "Überpack", "Being Human E-Cycle", "Aéromé", "Crystal", "The Game", "Noorein Kapoor Design",
  "Prerna Style File",
];

type Media = { type: "image"; src: string; alt: string } | { type: "reel"; slug: string; alt: string };

export type Feature = {
  id: string;
  name: string;
  sub: string;
  theme: "light" | "dark" | "navy";
  did: string[];
  background: string;
  solution: string;
  results: [string, string][];
  media: Media[];
};

export const featured: Feature[] = [
  {
    id: "disney",
    name: "Disney",
    sub: "Snow White · Lilo & Stitch · Elio",
    theme: "light",
    did: ["Social media marketing", "Release campaigns", "Reels"],
    background:
      "Disney India wanted to keep audiences engaged across three cinema releases, from live-action Snow White and Lilo & Stitch to Pixar’s Elio.",
    solution:
      "We turned reviews into Snow White posters, put up missing notices for Stitch and invited families to book seats for Elio. Each release had its own voice on social.",
    results: [
      ["54M+", "reach, Snow White"],
      ["278K+", "engagements"],
    ],
    media: [
      { type: "image", src: "/work/snow.jpg", alt: "Snow White critic quote poster for Disney India" },
      { type: "reel", slug: "disney-snow", alt: "Snow White release reel" },
      { type: "image", src: "/work/missing.jpg", alt: "Stitch missing poster for Lilo & Stitch" },
      { type: "image", src: "/work/ohana.jpg", alt: "Ohana creative for Lilo & Stitch" },
    ],
  },
  {
    id: "shelter6",
    name: "Shelter 6",
    sub: "Badshah’s vodka",
    theme: "dark",
    did: ["Social media marketing", "Content shoots", "Nightlife activations"],
    background:
      "For the launch of Badshah’s vodka, Shelter 6, we brought the energy of his live shows to the brand’s social channels.",
    solution:
      "We built the look around cobalt blue, bold type and nightlife photography. The team shot the launch content and created films for moments like Halloween.",
    results: [["5.4K+", "followers on a brand-new handle"]],
    media: [
      { type: "image", src: "/work/shots.jpg", alt: "Shelter 6 shot glasses in cobalt blue" },
      { type: "reel", slug: "s6-halloween", alt: "Shelter 6 Halloween reel" },
      { type: "image", src: "/work/nopary.jpg", alt: "Badshah in the No Party Without Shelter 6 poster" },
      { type: "image", src: "/work/s6cam.jpg", alt: "Shelter 6 campaign shoot" },
    ],
  },
  {
    id: "nne",
    name: "Nom Nom Express",
    sub: "Pan-Asian QSR launch",
    theme: "navy",
    did: ["Social media marketing", "Photo & video shoots", "Offline initiatives"],
    background:
      "Nom Nom Express was opening 51 outlets across Mumbai and starting its social channels from scratch.",
    solution:
      "We introduced Nommy, the brand’s mascot, alongside close-ups of the food. A film with Farah Khan drew 1.2 million organic views.",
    results: [
      ["1.2M", "organic views, one reel"],
      ["51", "outlets launched"],
      ["25K", "Instagram followers"],
    ],
    media: [
      { type: "image", src: "/work/hotmessy.jpg", alt: "Hot and Messy bao creative for Nom Nom Express" },
      { type: "reel", slug: "nne-farah", alt: "Nom Nom Express reel with Farah Khan" },
      { type: "image", src: "/work/nnegrid.jpg", alt: "Nom Nom Express Instagram grid" },
    ],
  },
];

export const categories = [
  "Entertainment",
  "Alcobev",
  "Food & hospitality",
  "Luxury & lifestyle",
  "Personal brands",
  "Organisations",
  "Real estate & B2B",
] as const;

export type Case = {
  id: string;
  name: string;
  category: (typeof categories)[number];
  image: string;
  board?: string;
  line: string;
  description: string;
  stats: [string, string][];
  did: string[];
};

export const cases: Case[] = [
  { id: "ll", name: "Living Liquidz", category: "Alcobev", image: "/work/jjj.jpg", board: "/work/llboard.jpg", line: "Share-worthy liquor content and a 37x return on ad spend.", description: "We gave Living Liquidz its identity on social: viral, relatable content that pulled 3,000 organic followers in a single month. We also elevated their website and app aesthetics and ran paid campaigns that returned 37x on spend.", stats: [["37x", "ROAS"], ["66.3K", "likes, one post"], ["58.4K", "shares"]], did: ["Social media", "Paid media", "Website design"] },
  { id: "prabhuji", name: "Prabhuji Nityanand", category: "Personal brands", image: "/work/pj.jpg", line: "A year’s growth target, hit in under six months with zero ads.", description: "The goal was 10K to 100K genuine followers in a year. We got there in less than six months through strategic content and audience engagement, without any paid media.", stats: [["10K → 100K", "organic followers"], ["15.7M+", "views"]], did: ["Social media", "Photo & video shoots"] },
  { id: "iskcon", name: "ISKCON Chowpatty", category: "Organisations", image: "/work/isk.jpg", line: "Viral in the first month of our partnership.", description: "Within the first month, ISKCON Chowpatty gained 8,000 organic followers, a single reel crossed 2 million views, and accounts reached rose by 450,000.", stats: [["2M+", "views in a month"], ["550%", "more accounts reached"]], did: ["Social media", "Photo & video shoots"] },
  { id: "glenwalk", name: "The Glenwalk", category: "Alcobev", image: "/work/gw.jpg", line: "Sanjay Dutt’s Scotch, in India, Dubai, Canada and New Zealand.", description: "With Sanjay Dutt as the face, we ran The Glenwalk’s social presence across Meta and LinkedIn. Multiple reels went viral, including the Baba Quarter reel at 1.6 million views.", stats: [["1.6M", "views, Baba Quarter"], ["1.5M+", "viral reel views"]], did: ["Social media", "Photo & video shoots"] },
  { id: "sapna", name: "Sapna Singhania", category: "Luxury & lifestyle", image: "/work/sapna.jpg", board: "/work/sapnaboard.jpg", line: "Luxury jewellery storytelling that sells.", description: "We revitalised Sapna Singhania’s social presence with visuals and storytelling that capture the craft behind each piece, growing sales and the customer base.", stats: [["10x", "sales, organically"], ["50x", "accounts reached"]], did: ["Social media", "Shoots"] },
  { id: "designone", name: "Design One", category: "Luxury & lifestyle", image: "/work/d1.jpg", board: "/work/d1board.jpg", line: "India’s largest charity exhibitions, themed and launched on social.", description: "Over 9 years we’ve created a new theme for every edition of Design One, in Mumbai and Delhi, and built the countdown, launch and on-ground content that fills the venue.", stats: [["9 yrs", "of association"], ["72K+", "Instagram followers"]], did: ["Social media marketing", "Branding & offline graphics", "Photo & video shoots"] },
  { id: "hiranandani", name: "Hiranandani", category: "Real estate & B2B", image: "/work/hira.jpg", board: "/work/hiraboard.jpg", line: "“Vichar Se Aakar Tak”, a Labour Day tribute to the people who build.", description: "A Labour Day campaign with a grid that transforms a building from raw foundation to finished landmark, supported by a YouTube hero film with founder Niranjan Hiranandani.", stats: [["+3%", "engagement rate"], ["Hero", "YouTube film"]], did: ["Social media", "Creative direction"] },
  { id: "bindu", name: "Dr. Bindu Sthalekar", category: "Personal brands", image: "/work/bindu.jpg", line: "A celebrity dermatologist, grown from 3,000 followers.", description: "With 25+ years of practice in Mumbai, Dr. Sthalekar came to us with 3,000 followers. Educational, myth-busting content took her past 55K organic followers, with reels crossing a million views.", stats: [["55K+", "organic followers"], ["1M+", "views, one reel"]], did: ["Social media", "Photo & video shoots"] },
  { id: "mansionz", name: "Mansionz", category: "Alcobev", image: "/work/mz.jpg", line: "Mumbai’s first experiential liquor store, from launch onward.", description: "We launched Mansionz on social, gave it a tone and identity, and stayed with the brand at every step: 5,000+ organic followers and houseful events through online promotion.", stats: [["585K", "reached organically"], ["45%", "more engagement"]], did: ["Social media", "Paid media", "Shoots"] },
  { id: "glenjourneys", name: "GlenJourneys", category: "Alcobev", image: "/work/years21.jpg", board: "/work/gjboard.jpg", line: "Ajay Devgn’s single malt, positioned as modern luxury.", description: "A storytelling-first strategy blending luxury, aspiration and lifestyle with the product, built around golf, tennis, refined travel and elevated living.", stats: [["Luxury", "positioning"]], did: ["Social media", "Content shoots"] },
  { id: "radiobar", name: "Radio Bar", category: "Food & hospitality", image: "/work/rb.jpg", line: "Mumbai, Hyderabad and Bangalore nightlife, plus an AR filter.", description: "We launched Radio Bar Bangalore’s page and revitalised Mumbai’s. Viral Bangalore content reached 1 lakh accounts in two weeks. We also built a 9 Years AR filter.", stats: [["55K+", "views, week one"], ["1 lakh", "accounts in 2 weeks"]], did: ["Social media", "Shoots", "AR filter", "Offline"] },
  { id: "nomnom", name: "Nom Nom", category: "Food & hospitality", image: "/work/laksa.jpg", board: "/work/nnboard.jpg", line: "Mumbai and Bangalore’s favourite Asian eatery, re-voiced.", description: "We revamped Nom Nom’s communication model with more relatable content and online-plus-offline strategies that lifted footfall.", stats: [["12K+", "views, week one of takeover"]], did: ["Social media", "Shoots"] },
  { id: "ansapack", name: "Ansapack", category: "Real estate & B2B", image: "/work/ansa.jpg", board: "/work/ansaboard.jpg", line: "LinkedIn from zero to 4,000+ followers in 10 months, organically.", description: "Ansapack is a full-service packaging company. We built its LinkedIn presence from scratch, with factory-floor reels, sustainability stories and bold B2B creatives, and grew the page from 0 to over 4,000 followers in 10 months with no paid promotion.", stats: [["0 → 4K+", "LinkedIn followers"], ["10 months", "fully organic"]], did: ["LinkedIn marketing", "B2B content", "Video & motion"] },
  { id: "aspectglobal", name: "Aspect Global", category: "Real estate & B2B", image: "/work/ag.jpg", board: "/work/agboard.jpg", line: "A conglomerate’s social, grown from 3,000 to 12,000 followers.", description: "Aspect Global spans bullion, realty, hospitality, logistics, project management and sports. We bring every business under one voice with leadership stories, culture content, festive films and business-vertical creatives.", stats: [["3K → 12K", "followers"]], did: ["Social media marketing", "Corporate storytelling", "Video & motion"] },
  { id: "ecomix", name: "Ecomix", category: "Real estate & B2B", image: "/work/eco.jpg", board: "/work/ecoboard.jpg", line: "A cement manufacturer, grown from 1,000 to 5,000 followers.", description: "We gave a heavy-industry brand a bold, green visual identity on Instagram: plant and process reels, sustainability stories, milestone posts and explainers such as Ready Mix Concrete 101.", stats: [["1K → 5K", "Instagram followers"]], did: ["Social media marketing", "B2B content", "Plant & process shoots"] },
  { id: "zee", name: "Zee Ad World", category: "Entertainment", image: "/work/zee.jpg", line: "Go-to-market narrative and B2B LinkedIn for Zee’s ad sales arm.", description: "We led Zee Ad World’s go-to-market presentation, turning business objectives into a clear launch narrative, and designed integrated online and offline strategy with a focus on B2B social and LinkedIn, including the Z Rise roadshow.", stats: [["GTM", "deck & narrative"], ["B2B", "LinkedIn strategy"]], did: ["Strategy", "Presentation design", "Social media"] },
  { id: "jahnavi", name: "Jahnavi Harrison", category: "Personal brands", image: "/work/jahnavi.jpg", board: "/work/jahnaviboard.jpg", line: "A British mantra musician’s page, made more active and personal.", description: "We revamped Jahnavi Harrison’s page to make it more active and engaging, growing reach and engagement while keeping an organic, personal touch.", stats: [["183K", "Instagram followers"]], did: ["Social media marketing"] },
  { id: "radhanath", name: "Radhanath Swami", category: "Personal brands", image: "/work/radhanath.jpg", board: "/work/radhanathboard.jpg", line: "A global spiritual teacher, author and activist, on every platform.", description: "We expanded Radhanath Swami’s social reach and engagement through targeted content and data-driven strategy across all his platforms.", stats: [["460K", "Instagram followers"]], did: ["Social media marketing"] },
  { id: "vani", name: "Vani School", category: "Organisations", image: "/work/vani.jpg", board: "/work/vaniboard.jpg", line: "Ancient wisdom for modern life, as reels, quotes and myth-busters.", description: "We built a recognisable content system for Vani School: teacher-led talking reels with bold type, calm quote cards, myth-vs-truth posts and illustrated meditation explainers.", stats: [], did: ["Social media marketing", "Reels & video", "Content design"] },
  { id: "ffl", name: "Food for Life", category: "Organisations", image: "/work/ffl.jpg", board: "/work/fflboard.jpg", line: "Turning meal drives into a reason to donate.", description: "We built Food for Life’s donation-led social: on-ground reels from meal drives and campaigns like Celebrate Differently and Your Cheat Day Can Be Someone’s Meal Day, all pointing people to donate.", stats: [["5.5K+", "views, top post"]], did: ["Social media marketing", "Donation campaigns", "On-ground shoots"] },
  { id: "mpower", name: "MPower Minds", category: "Real estate & B2B", image: "/work/mpowercase.jpg", board: "/work/mpboard.jpg", line: "Aditya Birla Education Trust’s mental health summit, two years running.", description: "Pre-event buzz to post-event amplification across Meta for the annual summit, true to MPower’s visual identity, plus on-ground event shoots.", stats: [["2", "consecutive summits"]], did: ["Social media", "Event shoots"] },
  { id: "prerna", name: "Prerna Style File", category: "Luxury & lifestyle", image: "/work/prerna.jpg", board: "/work/prernaboard.jpg", line: "Eight years of influencer, styling and jewellery partnerships.", description: "We manage influencer marketing, jewellery sourcing and styling for Prerna Goel across multiple jewellery brands, with content earning 7K+ likes and 200+ comments organically.", stats: [["8 yrs", "partnership"], ["7K+", "likes per post"]], did: ["Influencer marketing", "Styling"] },
  { id: "maison", name: "Maison", category: "Luxury & lifestyle", image: "/work/maison.jpg", line: "Logo, identity and launch for a members-only lounge in Bandra.", description: "From inception we crafted Maison’s logo and branding assets, then built and ran a social strategy that drove member sign-ups.", stats: [["0 → 1", "brand identity"]], did: ["Branding", "Social media"] },
  { id: "bullion", name: "Aspect Bullion", category: "Real estate & B2B", image: "/work/bull2.jpg", board: "/work/bullboard.jpg", line: "Brand identity from scratch, then festive campaigns that sell gold.", description: "We built Aspect Bullion & Refinery’s identity and voice from scratch, then amplified it with festive campaigns, product and delivery reels, activations, a lookbook and a coffee table book.", stats: [["500+", "followers in 15 days"]], did: ["Branding", "Look book", "Offline"] },
];

export const beforeAfter = [
  { id: "nj", name: "Stackables by NJ", category: "Jewellery brand", text: "An old phone-camera feed with no visual thread. We built an editorial look around styling, stacking and close-ups, and grew it organically.", stats: [["+3.5K", "followers in 6 months"], ["400K", "organic views"]] as [string, string][] },
  { id: "charlee", name: "Charlee", category: "All-day dining · Bandra", text: "An offer-led grid of match nights and beer deals. We reset it into a moody, food-and-cocktail-first feed people actually share.", stats: [["5K+", "shares"], ["7.7K", "followers"]] as [string, string][] },
  { id: "ll", name: "Living Liquidz", category: "Liquor retail", text: "Text-heavy templates and lockdown notices. We gave the brand a bold, witty, bottle-first identity, then backed it with paid campaigns.", stats: [["39.5K", "followers"], ["37x", "return on ad spend"]] as [string, string][] },
];

/** Service titles are also the allowed values of the enquiry form. */
export const services = [
  {
    title: "Social Media Marketing",
    detail: "We plan your content calendar, write and produce posts, and listen to your community. What people share, save and ask for shapes the next round.",
    includes: ["Content calendars", "Reels & stories", "Community management", "Influencer marketing", "AR filters", "Monthly reporting"],
    image: "/reels/disney-snow.jpg",
    proof: "Disney · 54M+ reach",
  },
  {
    title: "Branding",
    detail: "From a name and a tone of voice to type, colour and packaging, we build an identity people recognise even when your logo is out of frame.",
    includes: ["Brand creation", "Naming", "Identity systems", "Tone of voice", "Packaging", "Look books"],
    image: "/work/bull2.jpg",
    proof: "Aspect Bullion · identity from scratch",
  },
  {
    title: "Brand Consulting",
    detail: "We look at how your audience sees you, where competitors sit and what sets you apart. You leave with a clear position and a plan your team can use.",
    includes: ["Market positioning", "Consumer research", "Brand narratives", "Campaign strategy", "Go-to-market decks"],
    image: "/work/zee.jpg",
    proof: "Zee Ad World · go-to-market",
  },
  {
    title: "Performance Marketing",
    detail: "We test paid campaigns against a goal you care about, like qualified enquiries or purchases, and move spend towards the creative and audiences that deliver.",
    includes: ["Media planning", "Meta & LinkedIn ads", "Google Ads", "Lead generation", "Funnels & retargeting", "Analytics"],
    image: "/work/jjj.jpg",
    proof: "Living Liquidz · 37x ROAS",
  },
  {
    title: "Search Engine Optimization",
    detail: "We research how customers search, fix technical barriers and shape useful content so the right people can find you when they’re ready to act.",
    includes: ["Search research", "Technical fixes", "Content planning", "Local search"],
    image: "",
    proof: "",
  },
  {
    title: "Photography, Videography & Shoots",
    detail: "We take a shoot from moodboard and shot list to art direction, capture and final edit, with stills and video composed for the channels you use.",
    includes: ["Film production", "Photography", "Art direction", "Product & people styling", "Edit, grade & motion"],
    image: "/work/s6cam.jpg",
    proof: "Shelter 6 · campaign shoot",
  },
];

export const processSteps = [
  ["Discover", "We listen to you and your audience. What do people believe about your brand today, and what needs to change?"],
  ["Strategize", "We turn that gap into a creative direction, a channel plan and a way to measure progress."],
  ["Create", "We build the identity, write the stories and shoot the content that bring the idea to life, all in-house."],
  ["Amplify", "We put the work in front of people, study the response and use what we learn to sharpen the next release."],
];

export const founder = {
  name: "Chandni Jindal",
  role: "Founder",
  biography:
    "Eight years building social for India’s biggest brands and boldest founders. Every account at Moon Socials has her eyes on the strategy.",
  credential: "Harvard Business School certified in Social Media & Digital Marketing",
};

export const navigation = [
  { id: "home", label: "Home", href: "/#main" },
  { id: "about", label: "About us", href: "/#about" },
  { id: "services", label: "Services", href: "/#services" },
  { id: "work", label: "Work", href: "/#selected-work" },
  { id: "reels", label: "Reels", href: "/#work" },
  { id: "contact", label: "Contact us", href: "/contact" },
];

export const socials: { label: "Instagram" | "LinkedIn" | "WhatsApp"; url: string }[] = [
  { label: "Instagram", url: contact.instagram },
  { label: "LinkedIn", url: contact.linkedin },
  { label: "WhatsApp", url: contact.whatsapp },
];

export const numberLabel = (n: number) => String(n).padStart(2, "0");
