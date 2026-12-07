import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { NavigationItem } from "@/config/brand";

type MobileNavigationProps = {
  items: readonly NavigationItem[];
};

export function MobileNavigation({ items }: MobileNavigationProps) {
  return (
    <details className="group relative md:hidden">
      <summary
        aria-label="Ouvrir ou fermer la navigation principale"
        className="flex size-10 cursor-pointer list-none items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:bg-muted"
      >
        <Menu aria-hidden="true" className="size-5 group-open:hidden" />
        <X aria-hidden="true" className="hidden size-5 group-open:block" />
      </summary>
      <nav
        aria-label="Navigation mobile"
        className="absolute right-0 top-full mt-2 grid w-56 gap-1 rounded-xl border border-border bg-card p-2 shadow-lg"
      >
        {items.map((item) => (
          <Link
            className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            href={item.href}
            key={item.href}
          >
            {item.label}
          </Link>
        ))}
        <Link
          href="/connexion"
          className="rounded-lg px-3 py-2.5 text-sm font-medium text-primary hover:bg-muted"
        >
          Connexion
        </Link>
      </nav>
    </details>
  );
}
