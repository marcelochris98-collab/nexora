import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function CatalogPagination({
  page,
  previous,
  next,
}: {
  page: number;
  previous?: string;
  next?: string;
}) {
  if (!previous && !next) return null;
  const className = buttonVariants({
    variant: "outline",
    className: "min-h-11",
  });
  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
    >
      <p className="text-muted-foreground">Page {page}</p>
      <div className="flex flex-wrap gap-2">
        {previous && (
          <Link className={className} href={previous}>
            <ArrowLeft aria-hidden="true" /> Précédente
          </Link>
        )}
        {next && (
          <Link className={className} href={next}>
            Suivante <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
    </nav>
  );
}
