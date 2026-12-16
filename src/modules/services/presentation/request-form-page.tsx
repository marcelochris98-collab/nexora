import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { getServiceClient } from "../application/access";
import { saveRequest } from "../application/request-actions";
import { clientRequestsPath, newRequestPath } from "../domain/request";
import { getRequest, requestOptions } from "../infrastructure/requests";
import { RequestEditor } from "./request-editor";
import {
  ClientAccessRequired,
  RequestBackLink,
  RequestLayout,
} from "./request-layout";

export async function RequestFormPage({
  params,
}: {
  params?: Promise<{ id: string }>;
}) {
  const id = params ? (await params).id : null;
  if (id && !z.guid().safeParse(id).success) notFound();
  const detail = `${clientRequestsPath}/${id}`;
  const session = await getServiceClient(
    id ? `${detail}/modifier` : newRequestPath,
  );
  if (!session) return <ClientAccessRequired />;
  const { supabase, user } = session;
  const [request, options] = await Promise.all([
    id ? getRequest(supabase, id, user.id) : null,
    requestOptions(supabase),
  ]);
  if (id && !request) notFound();
  if (request && request.status !== "DRAFT") redirect(detail);
  const draftId = id ?? randomUUID();
  if (
    request?.category_id &&
    request.category_name &&
    !options.categories.some(({ id }) => id === request.category_id)
  ) {
    options.categories.push({
      id: request.category_id,
      name: request.category_name,
    });
  }

  return (
    <RequestLayout>
      <RequestBackLink href={id ? detail : "/#services"}>
        {id ? "Retour à la demande" : "Retour à Nexora Services"}
      </RequestBackLink>
      <PageHeader
        title={id ? "Modifier le brouillon" : "Déposer une demande"}
        description="Décrivez la prestation que vous souhaitez confier à un professionnel."
      />
      {options.categories.length ? (
        <RequestEditor
          key={`${draftId}:${request?.updated_at ?? ""}`}
          request={request}
          {...options}
          action={saveRequest.bind(null, draftId, request?.updated_at ?? null)}
        />
      ) : (
        <EmptyState
          title="Aucune catégorie disponible"
          description="Les catégories professionnelles sont nécessaires au dépôt d’une demande. Réessayez ultérieurement."
        />
      )}
    </RequestLayout>
  );
}
