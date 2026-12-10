import Link from "next/link";
import { brandConfig, primaryNavigation } from "@/config/brand";
import { Container } from "@/components/layout/container";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { buttonVariants } from "@/components/ui/button";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-6">
        <Link
          aria-label={`${brandConfig.name} — accueil`}
          className="shrink-0 rounded-sm"
          href="/"
        >
          <span className="font-heading text-lg font-bold tracking-tight text-primary">
            {brandConfig.name}
          </span>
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
        <div className="flex items-center gap-3">
          <Link
            href="/connexion"
            className="hidden rounded-sm text-sm font-medium text-primary md:inline-block"
          >
            Connexion
          </Link>
          <Link
            href="/inscription"
            className={buttonVariants({
              variant: "outline",
              size: "lg",
              className: "min-h-10",
            })}
          >
            S’inscrire
          </Link>
          <MobileNavigation items={primaryNavigation} />
        </div>
      </Container>
    </header>
  );
}
