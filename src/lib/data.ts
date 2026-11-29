/**
 * Event date with UTC offset, for example "2026-12-20T08:00:00+05:30".
 * Leave as null until the date is confirmed; the countdown then shows "--".
 */
export const EVENT_DATE: string | null = null;

export type Photo = { src: string; alt: string };

/** Gallery columns, top to bottom. */
export const GALLERY: Photo[][] = [
  [
    { src: "/images/players-high-fiving.webp", alt: "Players high-fiving" },
    { src: "/images/batters-running-between-wickets.webp", alt: "Batters running between wickets" },
    { src: "/images/fireworks-at-night.webp", alt: "Fireworks at night" },
    { src: "/images/a-guest-with-two-costumed-mascots.webp", alt: "A guest with two costumed mascots" },
  ],
  [
    { src: "/images/players-setting-the-field.webp", alt: "Players setting the field" },
    { src: "/images/tournament-trophies.webp", alt: "Tournament trophies" },
    { src: "/images/teammates-celebrating.webp", alt: "Teammates celebrating" },
    { src: "/images/commentators-at-the-stand.webp", alt: "Commentators at the stand" },
    { src: "/images/stumps-on-the-pitch.webp", alt: "Stumps on the pitch" },
  ],
  [
    { src: "/images/a-team-walking-onto-the-ground.webp", alt: "A team walking onto the ground" },
    { src: "/images/a-giant-fit-sixes-bat-at-the-venue.webp", alt: "A giant FIT Sixes bat at the venue" },
    { src: "/images/players-shaking-hands.webp", alt: "Players shaking hands" },
    { src: "/images/a-speaker-at-the-ceremony.webp", alt: "A speaker at the ceremony" },
  ],
];

/** Photos shown on the 3D ring, picked from the gallery in this order. */
export const RING_PHOTOS: Photo[] = [0, 4, 8, 1, 9, 5, 2].map((i) => GALLERY.flat()[i]);

export type Winner = { img: string; title: string; team: string };

export const WINNERS: Winner[] = [
  { img: "/images/2024-men-s-champions.webp", title: "2024 men's champions", team: "Revocare Solutions" },
  { img: "/images/2024-women-s-champions.webp", title: "2024 women's champions", team: "Vitalhub" },
  { img: "/images/2023-women-s-champions.webp", title: "2023 women's champions", team: "Creative Software" },
  { img: "/images/2022-women-s-champions.webp", title: "2022 women's champions", team: "Faculty of Information Technology" },
  { img: "/images/2023-men-s-champions.webp", title: "2023 men's champions", team: "DirectFN" },
];

export type Partner = { name: string; logo: string; tier: string; dark?: boolean };

export const PARTNERS: Partner[] = [
  { name: "Cloud Solutions International", logo: "/images/cloud-solutions-international.webp", tier: "Platinum" },
  { name: "Creative Software", logo: "/images/creative-software.webp", tier: "Gold" },
  { name: "Intervest Software Technologies", logo: "/images/intervest-software-technologies.webp", tier: "Silver" },
  { name: "Evonsys", logo: "/images/evonsys.webp", tier: "Silver", dark: true },
  { name: "Azbow", logo: "/images/azbow.webp", tier: "Silver" },
  { name: "XigeniX", logo: "/images/xigenix.webp", tier: "Bronze" },
  { name: "Thomson Reuters", logo: "/images/thomson-reuters.webp", tier: "Bronze" },
  { name: "Data Capture Experts", logo: "/images/data-capture-experts.webp", tier: "Bronze" },
];

export const STATS = [
  { value: 1000, label: "Undergraduates", bg: "/images/a-team-walking-onto-the-ground.webp" },
  { value: 50, label: "Matches", bg: "/images/batters-running-between-wickets.webp" },
  { value: 30, label: "Companies", bg: "/images/players-shaking-hands.webp" },
];

export const NAV_LINKS = [
  { href: "/#home", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/#winners", label: "Winners" },
  { href: "/#partners", label: "Partners" },
  { href: "/how-to-register", label: "How to register" },
];

export const SPONSORSHIP_COORDINATORS = [
  {
    name: "Ishan Hansaka",
    role: "Sponsorship Coordinator",
    phone: "(+94) 77 543 7008",
    phoneHref: "tel:+94775437008",
    email: "ishanhansakasilva@gmail.com",
    imageUrl: "/images/coordinators/ishan-hansaka.webp",
  },
  {
    name: "Rithara Kithmanthie",
    role: "Sponsorship Coordinator",
    phone: "(+94) 71 102 0853",
    phoneHref: "tel:+94711020853",
    email: "ritharaedirisinghe@gmail.com",
    imageUrl: "/images/coordinators/rithara-kithmanthie.webp",
  },
  {
    name: "Adithya Hewage",
    role: "Sponsorship Coordinator",
    phone: "(+94) 77 954 0709",
    phoneHref: "tel:+94779540709",
    email: "adithyahewage719@gmail.com",
    imageUrl: "/images/coordinators/adithya-hewage.webp",
  },
  {
    name: "Dinith Rathnayake",
    role: "Sponsorship Coordinator",
    phone: "(+94) 70 180 3826",
    phoneHref: "tel:+94701803826",
    email: "dinithoshada2003@gmail.com",
    imageUrl: "/images/coordinators/dinith-rathnayake.webp",
  },
  {
    name: "Prashani Bhagya",
    role: "Sponsorship Coordinator",
    phone: "(+94) 76 728 6307",
    phoneHref: "tel:+94767286307",
    email: "prashanibhagya73@gmail.com",
    imageUrl: "/images/coordinators/prashani-bhagya.webp",
  },
];
