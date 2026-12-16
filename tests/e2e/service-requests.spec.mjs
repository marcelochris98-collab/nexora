import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  localPublishableKey,
  localSql,
  localSupabaseUrl,
  makeTotp,
} from "../helpers/local-auth.mjs";

import {
  captureServicesScreen,
  createServiceAccount,
  loginServiceAccount,
} from "../helpers/services.mjs";
const newRequest = "/services/nouvelle-demande";
const clientRequests = "/espace/mes-demandes";
const adminRequests = "/admin/services/demandes";

async function fillRequest(page, title) {
  await page.getByLabel("Intitulé de la prestation").fill(title);
  await page.getByLabel("Catégorie professionnelle").selectOption({ index: 1 });
  await page
    .getByLabel("Description détaillée")
    .fill("Préparer des supports de formation pour une équipe fictive.");
  await page
    .getByLabel("Livrables attendus")
    .fill("Un guide et des exercices.");
  await page.getByLabel("Mode de travail").selectOption("REMOTE");
  await page.getByLabel("Acceptez-vous les débutants ?").selectOption("yes");
}

test("dépôt client, isolation et modération des demandes Services", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(180_000);
  const supabase = createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = await createServiceAccount(supabase, "CLIENT", "Client");
  const other = await createServiceAccount(supabase, "CLIENT", "Autre client");
  const admin = await createServiceAccount(supabase, "CANDIDATE", "Admin");
  localSql(`insert into public.user_roles (user_id, role_id)
    select '${admin.id}', id from public.roles where code = 'ADMIN'`);

  const title = `Formation fictive ${randomUUID().slice(0, 8)}`;
  const edited = `${title} modifiée`;
  const rejectTitle = `${title} à rejeter`;
  const rejectReason = "Précisez les livrables attendus.";
  const paginationTitle = `Pagination ${title}`;
  const secondary = await browser.newContext();
  const review = await secondary.newPage();

  try {
    await page.goto(newRequest);
    await expect(page).toHaveURL(/\/connexion\?retour=/);
    await loginServiceAccount(page, client);
    await expect(page).toHaveURL(newRequest);
    await expect(
      page.getByRole("heading", { name: "Déposer une demande" }),
    ).toBeVisible();

    await fillRequest(page, title);
    await page.getByLabel("Budget minimum").fill("50000");
    await page.getByLabel("Budget maximum").fill("80000");
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-02",
      "01-formulaire",
    );
    await page.getByLabel("Budget maximum").fill("20000");
    await page
      .getByRole("button", { name: "Enregistrer le brouillon" })
      .click();
    await expect(
      page.getByText("Le maximum doit être supérieur ou égal au minimum."),
    ).toBeVisible();
    await page.getByLabel("Budget maximum").fill("80000");
    await page
      .getByRole("button", { name: "Enregistrer le brouillon" })
      .click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Votre brouillon a été enregistré." }),
    ).toBeVisible();
    const draftId = new URL(page.url()).pathname.split("/").pop();

    await page.getByRole("link", { name: "Modifier ou soumettre" }).click();
    await expect(
      page.getByRole("heading", { name: "Modifier le brouillon" }),
    ).toBeVisible();
    const editor = page.getByRole("main");
    await expect(editor.getByLabel("Intitulé de la prestation")).toHaveValue(
      title,
    );
    await editor.getByLabel("Intitulé de la prestation").fill(edited);
    await editor.getByRole("button", { name: "Soumettre ma demande" }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Votre demande a été soumise." }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: edited })).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-02",
      "02-suivi-client",
    );

    await page.getByRole("link", { name: "Mes demandes", exact: true }).click();
    await page
      .getByRole("link", { name: "En attente de validation", exact: true })
      .click();
    await expect(page.getByRole("heading", { name: edited })).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-02",
      "03-mes-demandes",
    );

    await review.goto(
      `/connexion?retour=${encodeURIComponent(clientRequests)}`,
    );
    await loginServiceAccount(review, other);
    await expect(
      review.getByRole("heading", {
        name: "Vous n’avez pas encore de demande",
      }),
    ).toBeVisible();
    await review.goto(`${clientRequests}/${draftId}`);
    await expect(review.getByRole("heading", { name: edited })).toHaveCount(0);
    await review.goto(adminRequests);
    await expect(review).toHaveURL("/espace");
    await secondary.clearCookies();

    await page.goto(newRequest);
    await fillRequest(page, rejectTitle);
    await page.getByRole("button", { name: "Soumettre ma demande" }).click();
    await expect(
      page
        .getByRole("status")
        .filter({ hasText: "Votre demande a été soumise." }),
    ).toBeVisible();
    const rejectedId = new URL(page.url()).pathname.split("/").pop();

    await review.goto("/connexion");
    await loginServiceAccount(review, admin);
    await expect(review).toHaveURL("/espace");
    await review.goto(adminRequests);
    await expect(review).toHaveURL("/admin");
    await review
      .getByRole("button", { name: "Configurer la double authentification" })
      .click();
    const setup = review.locator("#mfa-setup-key");
    await expect(setup).toBeVisible();
    await review
      .getByLabel("Code de l’application")
      .fill(makeTotp(await setup.textContent()));
    await review.getByRole("button", { name: "Confirmer le code" }).click();
    await expect(
      review.getByText("Accès administratif confirmé."),
    ).toBeVisible();

    await review
      .getByRole("link", { name: "Modérer les demandes de prestations" })
      .click();
    await review.getByLabel("Rechercher par intitulé").fill(title);
    await review
      .getByLabel("Statut", { exact: true })
      .selectOption("SUBMITTED");
    await review
      .getByRole("button", { name: "Rechercher", exact: true })
      .click();
    await expect(review.getByText("2 demandes", { exact: true })).toBeVisible();
    await captureServicesScreen(
      review,
      testInfo,
      "recette-s3-02",
      "04-administration",
    );
    await review.getByRole("link", { name: `Ouvrir ${edited}` }).click();
    await expect(review).toHaveURL(`${adminRequests}/${draftId}`);
    await expect(review.getByRole("heading", { name: edited })).toBeVisible();
    await expect(
      review.getByRole("main").getByText("Client Fictif", { exact: true }),
    ).toBeVisible();
    await captureServicesScreen(
      review,
      testInfo,
      "recette-s3-02",
      "05-fiche-moderation",
    );
    await review
      .getByRole("button", { name: "Valider la demande" })
      .press("Enter");
    const publish = review.getByRole("dialog", { name: "Valider la demande" });
    await expect(publish).toBeVisible();
    await publish.getByRole("button", { name: "Publier la demande" }).click();
    await expect(
      review
        .getByRole("status")
        .filter({ hasText: "La demande a été validée et publiée." }),
    ).toBeVisible();

    await review.goto(`${adminRequests}/${rejectedId}`);
    await review.getByRole("button", { name: "Rejeter la demande" }).click();
    const reject = review.getByRole("dialog", { name: "Rejeter la demande" });
    await reject.getByLabel("Motif obligatoire").fill(rejectReason);
    await reject
      .getByRole("button", { name: "Confirmer", exact: true })
      .click();
    await expect(
      review
        .getByRole("status")
        .filter({ hasText: "La demande a été rejetée" }),
    ).toBeVisible();
    await page.goto(`${clientRequests}/${rejectedId}`);
    await expect(page.getByText(rejectReason, { exact: true })).toBeVisible();

    const anonymous = createClient(localSupabaseUrl, localPublishableKey());
    const visible = await anonymous
      .from("service_requests")
      .select("id, status")
      .in("id", [draftId, rejectedId]);
    expect(visible.error).toBeNull();
    expect(visible.data).toEqual([{ id: draftId, status: "OPEN" }]);

    const categoryId = localSql(
      `select category_id from public.service_requests where id = '${draftId}'`,
    );
    localSql(`insert into public.service_requests (client_id, category_id, title, description, work_mode, status)
      select '${other.id}', '${categoryId}', '${paginationTitle} ' || entry,
        'Demande fictive pour la pagination', 'REMOTE', 'DRAFT' from generate_series(1, 13) entry`);
    await review.goto(adminRequests);
    await review.getByLabel("Rechercher par intitulé").fill(paginationTitle);
    await review
      .getByLabel("Catégorie", { exact: true })
      .selectOption(categoryId);
    await review
      .getByRole("button", { name: "Rechercher", exact: true })
      .click();
    await expect(
      review.getByText("13 demandes", { exact: true }),
    ).toBeVisible();
    await expect(
      review.getByRole("link", { name: /^Ouvrir Pagination/ }),
    ).toHaveCount(12);
    await review.getByRole("link", { name: "Suivante" }).click();
    await expect(review.getByText("Page 2 sur 2")).toBeVisible();
    await expect(
      review.getByRole("link", { name: /^Ouvrir Pagination/ }),
    ).toHaveCount(1);
    const expiredPage = new URL(review.url());
    expiredPage.searchParams.set("page", "99");
    await review.goto(expiredPage.href);
    await expect(review).toHaveURL(
      (url) =>
        !url.searchParams.has("page") &&
        url.searchParams.get("q") === paginationTitle &&
        url.searchParams.get("categorie") === categoryId,
    );
    await expect(review.getByText("Page 1 sur 2")).toBeVisible();
  } finally {
    await secondary.close();
    localSql(`begin;
      create temporary table service_test_requests on commit drop as
        select id from public.service_requests
        where (client_id = '${client.id}' and title in ('${title}', '${edited}', '${rejectTitle}'))
          or (client_id = '${other.id}' and title like '${paginationTitle}%');
      delete from public.audit_logs where entity_type = 'SERVICE_REQUEST' and entity_id in (select id from service_test_requests);
      delete from public.service_status_history where request_id in (select id from service_test_requests);
      delete from public.service_requests where id in (select id from service_test_requests);
      delete from public.user_roles where user_id = '${admin.id}' and role_id in (select id from public.roles where code = 'ADMIN');
      commit;`);
  }
});
