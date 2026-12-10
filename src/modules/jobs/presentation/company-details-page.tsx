import { ArrowLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { ErrorState } from "@/components/shared/error-state";
import { buttonVariants } from "@/components/ui/button";
import { bookmarkState } from "../application/bookmarks";
import {
  getDirectoryCompany,
  listOfficialCompanyChannels,
} from "../application/company-directory";
import { listPublicJobCards } from "../application/public-catalog";
import { catalogDate, catalogPageSize, httpUrl } from "../catalog";
import { CompanyAcceptance } from "./company-acceptance";
import { JobCard } from "./job-card";
import { JobsPagination } from "./jobs-pagination";

function DirectoryLink() {
  return (
    <Link
      href="/entreprises"
      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Retour à l’annuaire
    </Link>
  );
}

export async function CompanyDetailsPage({
  slug,
  page,
}: {
  slug: string;
  page: number;
}) {
  let company;
  try {
    company = await getDirectoryCompany(slug);
  } catch {
    return (
      <Container className="py-8">
        <DirectoryLink />
        <ErrorState
          title="Fiche indisponible"
          description="Rechargez la page pour réessayer."
        />
      </Container>
    );
  }
  if (!company) notFound();

  const [active, official] = await Promise.allSettled([
    listPublicJobCards({ companyId: company.id, page }),
    listOfficialCompanyChannels(slug),
  ]);
  const website = httpUrl(company.website_url);
  const offers = active.status === "fulfilled" ? active.value : null;
  const channels =
    official.status === "fulfilled"
      ? official.value.flatMap((channel) => {
          const url = httpUrl(channel.official_url);
          return url ? [{ ...channel, url }] : [];
        })
      : null;
  const bookmarks = offers?.jobs.length
    ? await bookmarkState(offers.jobs.map(({ id }) => id))
    : null;
  const pageHref = (number: number) =>
    `/entreprises/${slug}${number > 1 ? `?page=${number}` : ""}`;

  return (
    <Container className="py-7 sm:py-10">
      <DirectoryLink />
      <header className="mt-4 rounded-2xl border bg-white p-5 sm:p-8">
        <h1 className="font-heading text-3xl font-bold break-words sm:text-4xl">
          {company.name}
        </h1>
        {(company.category || company.location) && (
          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
            {company.category && (
              <div>
                <dt className="font-semibold">Domaine</dt>
                <dd>{company.category}</dd>
              </div>
            )}
            {company.location && (
              <div>
                <dt className="font-semibold">Localisation</dt>
                <dd>{company.location}</dd>
              </div>
            )}
          </dl>
        )}
        {company.description && (
          <p className="mt-5 max-w-3xl leading-relaxed break-words whitespace-pre-line">
            {company.description}
          </p>
        )}
        {website && (
          <a
            href={website}
            rel="noreferrer"
            target="_blank"
            className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline"
          >
            Site officiel <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        )}
      </header>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section
          aria-labelledby="company-channels"
          className="self-start rounded-2xl border bg-white p-5 lg:col-start-2 lg:row-start-1"
        >
          <h2
            id="company-channels"
            className="mb-3 font-heading text-xl font-bold"
          >
            Candidatures spontanées
          </h2>
          <CompanyAcceptance status={company.acceptance_status} />
          {company.verified_at && (
            <p className="mt-2 text-sm text-muted-foreground">
              Vérification le {catalogDate(company.verified_at)}
            </p>
          )}
          {channels?.length ? (
            <ul className="mt-4 grid divide-y">
              {channels.map((channel) => (
                <li
                  key={`${channel.url}-${channel.acceptance_status}-${channel.verified_at}`}
                  className="grid gap-2 py-3"
                >
                  {(channels.length > 1 ||
                    channel.acceptance_status !==
                      company.acceptance_status) && (
                    <CompanyAcceptance status={channel.acceptance_status} />
                  )}
                  {(channels.length > 1 ||
                    channel.verified_at !== company.verified_at) && (
                    <p className="text-sm text-muted-foreground">
                      Vérifié le {catalogDate(channel.verified_at)}
                    </p>
                  )}
                  <a
                    href={channel.url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonVariants({
                      variant: "outline",
                      className: "min-h-11 text-primary",
                    })}
                  >
                    Accéder au canal officiel{" "}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {channels
                ? "Aucun lien officiel vérifié disponible."
                : "Les canaux sont momentanément indisponibles."}
            </p>
          )}
        </section>
        <section
          aria-labelledby="company-offers"
          className="min-w-0 lg:col-start-1 lg:row-start-1"
        >
          <h2
            id="company-offers"
            className="mb-4 font-heading text-2xl font-bold"
          >
            Offres actives
          </h2>
          {offers?.jobs.length ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {offers.jobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  bookmark={
                    bookmarks
                      ? {
                          connected: bookmarks.connected,
                          saved: bookmarks.ids.has(job.id),
                          returnTo: pageHref(page),
                        }
                      : undefined
                  }
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border bg-white p-4 text-sm text-muted-foreground">
              {offers
                ? "Aucune offre sur cette page."
                : "Les offres sont momentanément indisponibles."}
            </p>
          )}
          {offers && (
            <JobsPagination
              page={page}
              previous={page > 1 ? pageHref(page - 1) : undefined}
              next={
                page * catalogPageSize < offers.count
                  ? pageHref(page + 1)
                  : undefined
              }
            />
          )}
        </section>
      </div>
    </Container>
  );
}
