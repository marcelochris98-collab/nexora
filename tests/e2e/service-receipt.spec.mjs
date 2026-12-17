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

const catalog = "/services/missions";
const requests = "/espace/mes-demandes";
const adminRequests = "/admin/services/demandes";
const amount = /175\s000 FCFA/;
const description =
  "Former une équipe fictive à la gestion de projet et fournir un guide de suivi.";
const fixtureVersion = "recette-sprint-3";

function main(page) {
  return page.getByRole("main");
}

async function signIn(page, account, destination = "/espace") {
  await page.goto("/connexion");
  await loginServiceAccount(page, account);
  await expect(page).toHaveURL(destination);
}

async function capture(page, testInfo, screen) {
  await captureServicesScreen(page, testInfo, "recette-sprint-3", screen, {
    fullPage: false,
    checkImages: true,
  });
}

async function offer(page, missionUrl, name, price, testInfo) {
  await page.goto(missionUrl);
  await main(page)
    .getByRole("link", { name: "Envoyer une proposition", exact: true })
    .click();
  await expect(page).toHaveURL(`${missionUrl}/proposition`);
  await main(page).getByLabel("Message de présentation").fill(name);
  await main(page).getByLabel("Montant proposé (FCFA)").fill(price);
  await main(page).getByLabel("Durée estimée (jours)").fill("4");
  if (testInfo) await capture(page, testInfo, "08-formulaire-proposition");
  await main(page)
    .getByRole("button", { name: "Vérifier ma proposition" })
    .press("Enter");
  await expect(
    main(page).getByRole("heading", { name: "Vérifiez votre proposition" }),
  ).toBeVisible();
  await main(page)
    .getByRole("button", { name: "Envoyer ma proposition" })
    .click();
  await expect(
    main(page)
      .getByRole("status")
      .filter({ hasText: "Votre proposition a été envoyée." }),
  ).toBeVisible();
  return new URL(page.url()).pathname.split("/").pop();
}

test("recette Sprint 3 Services avec quatre comptes et 96 captures", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(240_000);
  const supabase = createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = await createServiceAccount(supabase, "CLIENT", "Client");
  const winner = await createServiceAccount(
    supabase,
    "PROVIDER",
    "Prestataire retenu",
  );
  const other = await createServiceAccount(
    supabase,
    "PROVIDER",
    "Autre prestataire",
  );
  const admin = await createServiceAccount(
    supabase,
    "CANDIDATE",
    "Administrateur",
  );
  const title = `Formation de recette ${randomUUID().slice(0, 8)}`;
  const contexts = [];
  async function accountPage() {
    const context = await browser.newContext();
    contexts.push(context);
    const account = await context.newPage();
    account.setDefaultTimeout(10_000);
    return account;
  }

  try {
    localSql(`begin;
      insert into public.user_roles (user_id, role_id) select '${admin.id}', id from public.roles where code = 'ADMIN';
      insert into public.professional_profiles (user_id, headline, availability, visibility) values
        ('${winner.id}', 'Formation à la gestion de projet', 'En semaine', 'PRIVATE'),
        ('${other.id}', 'Accompagnement de projets', 'Sur rendez-vous', 'PRIVATE');
      commit;`);
    const [clientPage, winnerPage, otherPage, adminPage] = await Promise.all([
      accountPage(),
      accountPage(),
      accountPage(),
      accountPage(),
    ]);

    await test.step("Dépôt client et absence de la demande dans le catalogue public", async () => {
      await page.goto("/");
      await expect(main(page).getByRole("heading", { level: 1 })).toBeVisible();
      await capture(page, testInfo, "01-accueil");
      await signIn(clientPage, client);
      await expect(
        main(clientPage).getByRole("region", { name: "Client", exact: true }),
      ).toBeVisible();
      await capture(clientPage, testInfo, "06-tableau-de-bord-client");
      await main(clientPage)
        .getByRole("link", { name: /^Déposer une demande/ })
        .click();
      const clientForm = main(clientPage);
      await clientForm.getByLabel("Intitulé de la prestation").fill(title);
      await clientForm
        .getByLabel("Catégorie professionnelle")
        .selectOption("10000000-0000-0000-0000-000000000013");
      await clientForm.getByLabel("Description détaillée").fill(description);
      await clientForm
        .getByLabel("Livrables attendus")
        .fill("Un guide et un atelier de formation.");
      await clientForm.getByLabel("Mode de travail").selectOption("HYBRID");
      await clientForm.getByLabel("Budget minimum").fill("150000");
      await clientForm.getByLabel("Budget maximum").fill("190000");
      await capture(clientPage, testInfo, "05-depot-demande");
      await clientForm
        .getByRole("button", { name: "Soumettre ma demande" })
        .click();
      await expect(
        clientForm
          .getByRole("status")
          .filter({ hasText: "Votre demande a été soumise." }),
      ).toBeVisible();
    });
    const clientDetail = new URL(clientPage.url()).pathname;
    const missionId = clientDetail.split("/").pop();
    const missionUrl = `${catalog}/${missionId}`;
    await page.goto(`${catalog}?${new URLSearchParams({ q: title })}`);
    await expect(
      main(page).getByRole("heading", { name: "Aucune mission trouvée" }),
    ).toBeVisible();

    await test.step("MFA administrateur, publication et navigation anonyme", async () => {
      await signIn(adminPage, admin, "/admin");
      await adminPage.goto(adminRequests);
      await expect(adminPage).toHaveURL("/admin");
      await adminPage
        .getByRole("button", { name: "Configurer la double authentification" })
        .click();
      const key = adminPage.locator("#mfa-setup-key");
      await expect(key).toBeVisible();
      await adminPage
        .getByLabel("Code de l’application")
        .fill(makeTotp(await key.textContent()));
      await adminPage
        .getByRole("button", { name: "Confirmer le code" })
        .click();
      const workspace = main(adminPage);
      await workspace
        .getByRole("link", { name: "Modérer les demandes de prestations" })
        .click();
      await workspace.getByLabel("Rechercher par intitulé").fill(title);
      await workspace
        .getByRole("button", { name: "Rechercher", exact: true })
        .click();
      await expect(
        workspace.getByRole("link", { name: `Ouvrir ${title}`, exact: true }),
      ).toBeVisible();
      await capture(adminPage, testInfo, "12-administration-demandes");
      await workspace
        .getByRole("link", { name: `Ouvrir ${title}`, exact: true })
        .click();
      await workspace
        .getByRole("button", { name: "Valider la demande" })
        .click();
      await adminPage
        .getByRole("dialog", { name: "Valider la demande" })
        .getByRole("button", { name: "Publier la demande" })
        .click();
      await expect(
        workspace
          .getByRole("status")
          .filter({ hasText: "La demande a été validée et publiée." }),
      ).toBeVisible();

      await page.goto("/services");
      await expect(
        main(page).getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      await capture(page, testInfo, "02-accueil-services");
      await main(page)
        .getByRole("link", { name: "Trouver une mission", exact: true })
        .press("Enter");
      await expect(page).toHaveURL(catalog);
      await expect(
        main(page).getByRole("link", {
          name: `Voir la mission ${title}`,
          exact: true,
        }),
      ).toBeVisible();
      await capture(page, testInfo, "03-catalogue");
      await main(page)
        .getByRole("link", { name: `Voir la mission ${title}`, exact: true })
        .click();
      await expect(
        main(page).getByRole("heading", { name: title, level: 1 }),
      ).toBeVisible();
      await capture(page, testInfo, "04-detail-mission");
    });

    await signIn(winnerPage, winner);
    await expect(
      main(winnerPage).getByRole("region", {
        name: "Prestataire",
        exact: true,
      }),
    ).toBeVisible();
    await capture(winnerPage, testInfo, "09-tableau-de-bord-prestataire");
    await signIn(otherPage, other);
    const accepted = await offer(
      winnerPage,
      missionUrl,
      "Je propose un atelier et une mise en pratique.",
      "175000",
      testInfo,
    );
    const rejected = await offer(
      otherPage,
      missionUrl,
      "Je propose une formation et des exercices.",
      "165000",
    );
    const comparison = `${adminRequests}/${missionId}/propositions`;

    await test.step("Comparaison, présélection et enregistrement d’un accord de recette", async () => {
      await adminPage.goto("/admin/services/propositions");
      const list = main(adminPage)
        .getByRole("listitem")
        .filter({ hasText: title });
      await expect(list).toHaveCount(2);
      await capture(adminPage, testInfo, "13-administration-propositions");
      await list
        .first()
        .getByRole("link", { name: `Comparer les propositions de ${title}` })
        .click();
      await expect(adminPage).toHaveURL((url) => url.pathname === comparison);
      for (const id of [accepted, rejected]) {
        const card = main(adminPage).locator(`article[id="${id}"]`);
        await card
          .getByRole("button", { name: "Présélectionner", exact: true })
          .click();
        await adminPage
          .getByRole("dialog", { name: "Présélectionner" })
          .getByRole("button", { name: "Confirmer la présélection" })
          .click();
        await expect(
          card.getByText("Présélectionnée", { exact: true }),
        ).toBeVisible();
      }
      await capture(adminPage, testInfo, "14-preselection");
      const selected = main(adminPage).locator(`article[id="${accepted}"]`);
      await selected
        .getByRole("button", { name: "Consigner un accord" })
        .click();
      const note = adminPage.getByRole("dialog", {
        name: "Consigner un accord",
      });
      await note
        .getByRole("combobox", { name: "Signataire", exact: true })
        .selectOption("PROVIDER");
      await note
        .getByRole("combobox", { name: "Payeur de la commission" })
        .selectOption("CLIENT");
      await note
        .getByLabel("Date de l’accord", { exact: true })
        .fill("2026-01-03");
      await note.getByLabel("Heure de l’accord (Douala)").fill("11:30");
      await note.getByLabel("Taux convenu (%)").fill("12,5");
      await note.getByLabel("Version des conditions").fill(fixtureVersion);
      await note.getByRole("checkbox").check();
      await note.getByRole("button", { name: "Enregistrer l’accord" }).click();
      await expect(
        selected.getByText(`Version ${fixtureVersion} · 12.5 %`),
      ).toBeVisible();
    });

    await test.step("Attribution, suivi privé et vérification de l’audit", async () => {
      const selected = main(adminPage).locator(`article[id="${accepted}"]`);
      await selected
        .getByRole("button", { name: "Attribuer la mission" })
        .click();
      const assignment = adminPage.getByRole("dialog", {
        name: "Attribuer la mission",
      });
      await assignment.getByLabel("Montant convenu (FCFA)").fill("175000");
      await assignment
        .getByLabel("Début prévu (facultatif)")
        .fill("2030-02-12");
      await assignment
        .getByLabel("Fin prévue (facultative)")
        .fill("2030-02-16");
      await capture(adminPage, testInfo, "15-dialogue-attribution");
      await assignment
        .getByRole("button", { name: "Confirmer l’attribution" })
        .click();
      await expect(
        main(adminPage)
          .getByRole("status")
          .filter({ hasText: "La mission a été attribuée." }),
      ).toBeVisible();

      await adminPage.goto("/admin/services/attributions");
      await expect(
        main(adminPage)
          .getByRole("listitem")
          .filter({ hasText: title })
          .getByText(amount),
      ).toBeVisible();
      await capture(adminPage, testInfo, "16-administration-attributions");
      await adminPage.goto(`${adminRequests}/${missionId}`);
      await expect(
        main(adminPage).getByText("Publiée → Attribuée", { exact: true }),
      ).toBeVisible();

      await clientPage.goto(requests);
      await expect(
        main(clientPage).getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      await capture(clientPage, testInfo, "07-mes-demandes");
      await main(clientPage)
        .getByRole("link", { name: `Consulter ${title}`, exact: true })
        .click();
      await expect(
        main(clientPage).getByRole("heading", {
          name: "Attributions de la mission",
        }),
      ).toBeVisible();
      await expect(main(clientPage).getByText(amount)).toBeVisible();

      await winnerPage.goto("/espace/mes-propositions");
      await expect(
        main(winnerPage).getByText("Acceptée", { exact: true }),
      ).toBeVisible();
      await capture(winnerPage, testInfo, "10-mes-propositions");
      await winnerPage.goto("/espace/mes-missions");
      await expect(main(winnerPage).getByText(amount)).toBeVisible();
      await capture(winnerPage, testInfo, "11-mes-missions");

      await otherPage.goto("/espace/mes-propositions");
      await expect(
        main(otherPage).getByText("Rejetée", { exact: true }),
      ).toBeVisible();
      await otherPage.goto("/espace/mes-missions");
      await expect(
        main(otherPage).getByRole("heading", {
          name: "Aucune mission attribuée",
        }),
      ).toBeVisible();
      await otherPage.goto(`${missionUrl}/proposition`);
      await expect(
        main(otherPage).getByText("Cette mission n’est pas disponible", {
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        main(otherPage).getByRole("button", { name: "Envoyer ma proposition" }),
      ).toHaveCount(0);
      await page.goto(missionUrl);
      await expect(
        main(page).getByText("Cette mission n’est pas disponible", {
          exact: true,
        }),
      ).toBeVisible();

      const history =
        localSql(`select string_agg(previous_status || '>' || new_status, ',' order by created_at, id)
        from public.service_status_history where request_id = '${missionId}'`);
      expect(history).toBe("DRAFT>SUBMITTED,SUBMITTED>OPEN,OPEN>ASSIGNED");
      const audit = JSON.parse(
        localSql(`select jsonb_build_object(
        'attributions', count(distinct assignment.id),
        'acteur', bool_and(event.actor_id = '${admin.id}'),
        'evenements', array_agg(event.entity_type || ':' || event.action order by event.entity_type),
        'proposition', min(assignment.proposal_id::text)
        ) from public.service_assignments assignment join public.audit_logs event on event.correlation_id = assignment.id
        where assignment.request_id = '${missionId}'`),
      );
      expect(audit).toEqual({
        attributions: 1,
        acteur: true,
        proposition: accepted,
        evenements: [
          "SERVICE_ASSIGNMENT:CREATED",
          "SERVICE_PROPOSAL:STATUS_CHANGED",
          "SERVICE_PROPOSAL:STATUS_CHANGED",
          "SERVICE_REQUEST:STATUS_CHANGED",
        ],
      });
    });
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
    localSql(`begin;
      create temp table sprint3_requests on commit drop as
        select id from public.service_requests where client_id = '${client.id}' and title = '${title}';
      create temp table sprint3_proposals on commit drop as
        select id from public.service_proposals where request_id in (select id from sprint3_requests);
      delete from public.audit_logs where entity_id in (select id from sprint3_requests)
        or entity_id in (select id from sprint3_proposals)
        or entity_id in (select id from public.service_assignments where request_id in (select id from sprint3_requests))
        or entity_id in (select id from public.commercial_agreements where proposal_id in (select id from sprint3_proposals));
      delete from public.service_status_history where request_id in (select id from sprint3_requests);
      delete from public.service_assignments where request_id in (select id from sprint3_requests);
      delete from public.commercial_agreements where proposal_id in (select id from sprint3_proposals);
      delete from public.service_shortlists where request_id in (select id from sprint3_requests);
      delete from public.service_proposals where id in (select id from sprint3_proposals);
      delete from public.service_requests where id in (select id from sprint3_requests);
      delete from public.professional_profiles where user_id in ('${winner.id}', '${other.id}');
      delete from public.user_roles where user_id = '${admin.id}' and role_id in (select id from public.roles where code = 'ADMIN');
      commit;`);
  }
});
