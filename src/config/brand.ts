export const brandConfig = {
  name: "Nexora",
  tagline: "Ton talent mérite une opportunité.",
  assets: {
    logoHorizontal: "/brand/logo-horizontal.png",
  },
  palette: {
    emerald: "#176E55",
    deepGreen: "#102820",
    background: "#F7F8F5",
    white: "#FFFFFF",
    gold: "#E7B65C",
  },
} as const;

export const pageBackgrounds = {
  home: "/images/home/home-hero.jpg",
  authentication: "/images/home/home-hero.jpg",
  jobs: "/images/jobs/jobs-hero.webp",
  services: "/images/services/services-hero.webp",
  career: "/images/career/career-hero.webp",
  companies: "/images/companies/companies-hero.webp",
} as const;

export const primaryNavigation = [
  { label: "Jobs", href: "/#jobs" },
  { label: "Services", href: "/#services" },
  { label: "Career", href: "/#career" },
] as const;

export type NavigationItem = (typeof primaryNavigation)[number];
