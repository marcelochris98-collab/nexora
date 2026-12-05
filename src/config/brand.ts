export const brandConfig = {
  name: "Nexora",
  tagline: "Ton talent mérite une opportunité.",
  palette: {
    emerald: "#176E55",
    deepGreen: "#102820",
    background: "#F7F8F5",
    white: "#FFFFFF",
    gold: "#E7B65C",
  },
  assets: {
    logoHorizontal: "/brand/logo-horizontal.png",
    logoStacked: "/brand/logo-stacked.png",
    monogram: "/brand/monogram.png",
    appIcon: "/brand/app-icon.png",
    homeHero: "/images/home/home-hero.jpg",
  },
} as const;

export const primaryNavigation = [
  { label: "Jobs", href: "/#jobs" },
  { label: "Services", href: "/#services" },
  { label: "Career", href: "/#career" },
] as const;

export type NavigationItem = (typeof primaryNavigation)[number];
