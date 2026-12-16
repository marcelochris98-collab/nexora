"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { SignOutButton } from "@/modules/identity/presentation/sign-out-button";

const items = [
  { name: "Accueil", href: "/" },
  { name: "Jobs", href: "/jobs" },
  { name: "Services", href: "/services" },
  { name: "Career", href: "/#career" },
  { name: "Entreprises", href: "/entreprises" },
];

export function PublicNavigation({ connected }: { connected: boolean }) {
  const pathname = usePathname();
  const mobile = useRef<HTMLDetailsElement>(null);
  const current =
    pathname.startsWith("/jobs") || pathname === "/stages"
      ? "/jobs"
      : pathname.startsWith("/entreprises/")
        ? "/entreprises"
        : pathname.startsWith("/services/")
          ? "/services"
          : pathname;
  const itemClass =
    "flex min-h-11 items-center rounded-md px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary";
  const links = (mobileMenu: boolean) =>
    items.map(({ name, href }) => (
      <Link
        key={href}
        href={href}
        className={itemClass}
        aria-current={href === current ? "page" : undefined}
        onClick={
          mobileMenu
            ? () => {
                if (mobile.current) mobile.current.open = false;
              }
            : undefined
        }
      >
        {name}
      </Link>
    ));
  const account = connected ? (
    <>
      <Link href="/espace" className={itemClass}>
        Mon espace
      </Link>
      <Link href="/profil" className={itemClass}>
        Profil
      </Link>
      <Link
        href="/favoris"
        className={itemClass}
        aria-current={current === "/favoris" ? "page" : undefined}
      >
        Favoris
      </Link>
      <SignOutButton />
    </>
  ) : (
    <>
      <Link href="/connexion" className={itemClass}>
        Connexion
      </Link>
      <Link
        href="/inscription"
        className={buttonVariants({ className: "min-h-11 px-4" })}
      >
        S’inscrire
      </Link>
    </>
  );

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="hidden items-center gap-1 lg:flex"
      >
        {links(false)}
      </nav>
      <div className="hidden items-center gap-1.5 lg:flex">{account}</div>
      <details ref={mobile} className="group relative lg:hidden">
        <summary
          aria-label="Navigation principale"
          className="grid size-11 cursor-pointer list-none place-items-center rounded-lg border bg-white text-primary hover:bg-muted"
        >
          <Menu aria-hidden="true" className="size-5 group-open:hidden" />
          <X aria-hidden="true" className="hidden size-5 group-open:block" />
        </summary>
        <nav
          aria-label="Navigation mobile"
          className="absolute right-0 top-full mt-2 grid max-h-[75dvh] w-60 gap-1 overflow-y-auto rounded-xl border bg-white p-2 shadow-lg"
        >
          {links(true)}
          <div className="mt-1 grid gap-1 border-t pt-1">{account}</div>
        </nav>
      </details>
    </>
  );
}
