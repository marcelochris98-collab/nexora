import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { missionsPath } from "@/modules/services/domain/catalog";
import { RequestLayout } from "@/modules/services/presentation/request-layout";

export default function NotFound() {
  return (
    <RequestLayout>
      <h1 className="sr-only">Mission indisponible</h1>
      <EmptyState
        title="Cette mission n’est pas disponible"
        description="Retrouvez les demandes actuellement ouvertes dans le catalogue."
        action={
          <Link
            href={missionsPath}
            className={buttonVariants({ className: "min-h-11" })}
          >
            Voir les missions ouvertes
          </Link>
        }
      />
    </RequestLayout>
  );
}
