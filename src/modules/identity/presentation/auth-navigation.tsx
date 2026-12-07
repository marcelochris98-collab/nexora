import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function AuthNavigation({ href }: { href: "/" | "/connexion" }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 self-start rounded-sm text-sm font-semibold text-primary underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {href === "/" ? "Retour à l’accueil" : "Retour à la connexion"}
    </Link>
  );
}
