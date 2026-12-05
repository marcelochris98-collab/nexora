import Image from "next/image";
import Link from "next/link";
import { brandConfig, primaryNavigation } from "@/config/brand";
import { Container } from "@/components/layout/container";
import { MobileNavigation } from "@/components/layout/mobile-navigation";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link
          aria-label={`${brandConfig.name} — accueil`}
          className="shrink-0 rounded-sm"
          href="/"
        >
          <Image
            alt=""
            className="h-auto w-36 sm:w-40"
            height={44}
            src={brandConfig.assets.logoHorizontal}
            sizes="(min-width: 640px) 160px, 144px"
            width={160}
          />
        </Link>
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-8 md:flex"
        >
          {primaryNavigation.map((item) => (
            <Link
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              href={item.href}
              key={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <MobileNavigation items={primaryNavigation} />
      </Container>
    </header>
  );
}
