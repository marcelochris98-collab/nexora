import { Bookmark } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { listBookmarks } from "../application/bookmarks";
import { catalogPageSize } from "../catalog";
import { BookmarkForm } from "./bookmark-form";
import { JobCard } from "./job-card";
import { JobsPagination } from "./jobs-pagination";

function pageHref(page: number) {
  return page > 1 ? `/favoris?page=${page}` : "/favoris";
}

export async function BookmarksPage({ page }: { page: number }) {
  const { entries, count } = await listBookmarks(page);
  return (
    <Container className="py-8 sm:py-12">
      <h1 className="mb-6 font-heading text-3xl font-bold sm:text-4xl">
        Mes favoris
      </h1>
      {entries.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {entries.map(({ id, job }) =>
            job ? (
              <JobCard
                key={id}
                job={job}
                bookmark={{
                  connected: true,
                  saved: true,
                  returnTo: pageHref(page),
                }}
              />
            ) : (
              <article
                key={id}
                className="flex flex-col items-start gap-3 rounded-2xl border bg-white p-5"
              >
                <h2 className="font-heading text-lg font-bold">
                  Offre indisponible
                </h2>
                <p className="text-sm text-muted-foreground">
                  Cette offre enregistrée a été retirée du catalogue.
                </p>
                <BookmarkForm
                  jobId={id}
                  connected
                  saved
                  returnTo={pageHref(page)}
                />
              </article>
            ),
          )}
        </div>
      ) : (
        <EmptyState
          title={
            count ? "Aucun favori sur cette page" : "Aucune offre enregistrée"
          }
          description="Enregistrez les offres qui vous intéressent pour les retrouver ici."
          icon={<Bookmark className="size-5" />}
          action={
            <Link
              href={count ? "/favoris" : "/jobs"}
              className={buttonVariants({ className: "min-h-11" })}
            >
              {count ? "Revenir aux favoris" : "Explorer les offres"}
            </Link>
          }
        />
      )}
      <JobsPagination
        page={page}
        previous={page > 1 && entries.length ? pageHref(page - 1) : undefined}
        next={page * catalogPageSize < count ? pageHref(page + 1) : undefined}
      />
    </Container>
  );
}
