import { ArrowRight, Building2, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageBackgrounds } from "@/config/brand";
import {
  companyFilters,
  listCompanies,
} from "../application/company-directory";
import { catalogPage, type SearchParams } from "../catalog";
import { CompanyAcceptance } from "./company-acceptance";
import { JobsPagination } from "./jobs-pagination";

const fields = [
  { key: "q", label: "Nom de l’entreprise", max: 200 },
  { key: "domaine", label: "Domaine", max: 100 },
  { key: "ville", label: "Ville", max: 100 },
] as const;

export async function CompanyDirectoryPage({
  params,
}: {
  params: SearchParams;
}) {
  const filters = companyFilters(params);
  const page = catalogPage(params.page);
  const search = new URLSearchParams();
  for (const { key } of fields) if (filters[key]) search.set(key, filters[key]);
  const pageHref = (number: number) => {
    const query = new URLSearchParams(search);
    if (number > 1) query.set("page", String(number));
    return query.size ? `/entreprises?${query}` : "/entreprises";
  };
  const result = await listCompanies(filters, page).catch(() => null);
  const showPhoto =
    process.env.NODE_ENV === "development" &&
    process.env.NEXORA_LOCAL_COMPANIES_PHOTO === "1";
  return (
    <>
      <section className="relative isolate overflow-hidden bg-foreground py-10 text-white sm:py-14">
        {showPhoto && (
          <Image
            src={pageBackgrounds.companies}
            alt=""
            fill
            sizes="100vw"
            className="-z-20 object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#102820f7,#14523fbd)]"
        />
        <Container>
          <h1 className="font-heading text-3xl font-bold sm:text-5xl">
            Annuaire des entreprises
          </h1>
          <p className="mt-3 max-w-xl leading-relaxed">
            Consultez les fiches et découvrez où envoyer une candidature
            spontanée.
          </p>
          <form
            action="/entreprises"
            method="get"
            aria-label="Rechercher des entreprises"
            className="mt-6 grid max-w-5xl items-end gap-3 rounded-2xl bg-white p-4 text-foreground sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_auto]"
          >
            {fields.map(({ key, label, max }) => (
              <div key={key} className="grid min-w-0 gap-2">
                <Label htmlFor={`company-${key}`}>{label}</Label>
                <Input
                  id={`company-${key}`}
                  name={key}
                  type="search"
                  defaultValue={filters[key]}
                  maxLength={max}
                  className="min-h-11 bg-background"
                />
              </div>
            ))}
            <Button type="submit" className="min-h-11 px-4">
              <Search aria-hidden="true" /> Rechercher
            </Button>
          </form>
        </Container>
      </section>
      <Container className="py-8 sm:py-10">
        {search.size > 0 && (
          <Link
            href="/entreprises"
            className="mb-4 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline"
          >
            Réinitialiser la recherche
          </Link>
        )}
        {!result ? (
          <ErrorState
            title="Annuaire indisponible"
            description="Rechargez la page pour réessayer."
          />
        ) : result.companies.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {result.companies.map((company) => (
              <article
                key={company.id}
                className="flex min-w-0 flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Building2 aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-heading text-lg font-bold break-words">
                      {company.name}
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {[company.category, company.location]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <CompanyAcceptance status={company.acceptance_status} />
                <Link
                  className={buttonVariants({
                    variant: "outline",
                    className: "mt-auto min-h-11 justify-between text-primary",
                  })}
                  href={`/entreprises/${company.slug}`}
                  aria-label={`Voir la fiche de ${company.name}`}
                >
                  Voir la fiche <ArrowRight aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            title="Aucune entreprise trouvée"
            description="Essayez un autre nom, domaine ou une autre ville."
            icon={<Building2 className="size-5" />}
          />
        )}
        {result && (
          <JobsPagination
            page={page}
            previous={page > 1 ? pageHref(page - 1) : undefined}
            next={result.more ? pageHref(page + 1) : undefined}
          />
        )}
      </Container>
    </>
  );
}
