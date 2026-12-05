import Image from "next/image";
import Link from "next/link";
import { brandConfig, primaryNavigation } from "@/config/brand";
import { Container } from "@/components/layout/container";

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <Container className="flex flex-col gap-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <Link
            aria-label={`${brandConfig.name} — accueil`}
            className="w-fit rounded-sm"
            href="/"
          >
            <Image
              alt=""
              className="h-auto w-32"
              height={39}
              src={brandConfig.assets.logoHorizontal}
              sizes="128px"
              width={140}
            />
          </Link>
          <p className="text-sm text-muted-foreground">{brandConfig.tagline}</p>
        </div>
        <nav
          aria-label="Navigation de pied de page"
          className="flex flex-wrap gap-x-6 gap-y-3"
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
      </Container>
    </footer>
  );
}
