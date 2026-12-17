import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { proposalsPath } from "@/modules/services/domain/proposal";
import { RequestLayout } from "@/modules/services/presentation/request-layout";

export default function NotFound() {
  return (
    <RequestLayout>
      <h1 className="sr-only">Proposition indisponible</h1>
      <EmptyState
        title="Cette proposition est indisponible"
        description="Vous pouvez consulter vos propres propositions dans votre espace."
        action={
          <Link
            href={proposalsPath}
            className={buttonVariants({ className: "min-h-11" })}
          >
            Mes propositions
          </Link>
        }
      />
    </RequestLayout>
  );
}
