import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  localPublishableKey,
  localSql,
  localSupabaseUrl,
} from "../helpers/local-auth.mjs";
import {
  captureServicesScreen,
  createServiceAccount,
  loginServiceAccount,
} from "../helpers/services.mjs";

const missions = "/services/missions";
const proposals = "/espace/mes-propositions";
const assigned = "/espace/mes-missions";
const folder = "recette-s3-04";

test("propositions Services, espace multirôle et attribution privée", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(8_000);
  const supabase = createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = await createServiceAccount(supabase, "CLIENT", "Client");
  const provider = await createServiceAccount(
    supabase,
    ["CANDIDATE", "PROVIDER", "CLIENT"],
    "Prestataire",
  );
  const profile = randomUUID();
  const proposalMission = randomUUID();
  const raceMission = randomUUID();
  const ownMission = randomUUID();
  const tag = randomUUID().slice(0, 8);
  const title = `Formation fictive ${tag}`;
  const assignedTitle = `Atelier fictif ${tag}`;
  const message =
    "Je propose une préparation, une session et un guide pour la mise en pratique.";
  const workspace = page.getByRole("main");
  const proposalForm = `${missions}/${proposalMission}/proposition`;
  const second = await browser.newContext();
  const clientPage = await second.newPage();
  const requestIds = `('${proposalMission}', '${raceMission}', '${ownMission}')`;

  try {
    localSql(`begin;
      insert into public.professional_profiles (id, user_id, headline, bio, availability, visibility)
      values ('${profile}', '${provider.id}', 'Formation professionnelle', 'Profil fictif de recette.', 'Disponible en semaine', 'PRIVATE');
      insert into public.service_requests (id, client_id, category_id, title, description, expected_deliverables, work_mode, status, published_at) values
        ('${proposalMission}', '${client.id}', '10000000-0000-0000-0000-000000000011', '${title}',
          'Former une équipe fictive.', 'Un guide de prise en main.', 'REMOTE', 'OPEN', now()),
        ('${raceMission}', '${client.id}', '10000000-0000-0000-0000-000000000011', '${assignedTitle}',
          'Former une seconde équipe fictive.', 'Les supports de la formation.', 'HYBRID', 'OPEN', now()),
        ('${ownMission}', '${provider.id}', '10000000-0000-0000-0000-000000000011', 'Demande propre fictive ${tag}',
          'Demande de recette du prestataire multirôle.', null, 'REMOTE', 'OPEN', now());
      commit;`);

    await page.goto(`${missions}/${proposalMission}`);
    await workspace
      .getByRole("link", { name: "Envoyer une proposition" })
      .click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/connexion" &&
        url.searchParams.get("retour") ===
          `${missions}/${proposalMission}?proposition=1`,
    );
    await loginServiceAccount(page, provider);
    await expect(page).toHaveURL(proposalForm);
    await expect(
      workspace.getByRole("heading", {
        name: "Aperçu de votre profil professionnel",
      }),
    ).toBeVisible();
    await expect(
      workspace.getByText("Formation professionnelle", { exact: true }),
    ).toBeVisible();

    await workspace.getByLabel("Message de présentation").fill(message);
    await workspace.getByLabel("Montant proposé (FCFA)").fill("-1");
    await workspace.getByLabel("Durée estimée (jours)").fill("10");
    await workspace
      .getByRole("button", { name: "Vérifier ma proposition" })
      .click();
    await expect(workspace.getByRole("alert")).toContainText("montant entier");
    await workspace.getByLabel("Montant proposé (FCFA)").fill("0");
    await captureServicesScreen(
      page,
      testInfo,
      folder,
      "01-formulaire-proposition",
    );

    await workspace
      .getByRole("button", { name: "Vérifier ma proposition" })
      .click();
    await expect(
      workspace.getByRole("heading", { name: "Vérifiez votre proposition" }),
    ).toBeVisible();
    await expect(workspace.getByText("0 FCFA", { exact: true })).toBeVisible();
    await expect(
      workspace.getByText("10 jours", { exact: true }),
    ).toBeVisible();
    await workspace
      .getByRole("button", { name: "Modifier", exact: true })
      .click();
    await expect(workspace.getByLabel("Message de présentation")).toHaveValue(
      message,
    );
    await workspace
      .getByRole("button", { name: "Vérifier ma proposition" })
      .click();
    await workspace
      .getByRole("button", { name: "Envoyer ma proposition", exact: true })
      .click();
    await expect(
      workspace
        .getByRole("status")
        .filter({ hasText: "Votre proposition a été envoyée." }),
    ).toBeVisible();
    const proposalId = new URL(page.url()).pathname.split("/").pop();
    await expect(workspace.getByText(message, { exact: true })).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      folder,
      "02-detail-proposition",
    );

    await page.goto(`${missions}/${proposalMission}`);
    await expect(
      workspace.getByRole("link", { name: "Voir ma proposition" }),
    ).toHaveAttribute("href", `${proposals}/${proposalId}`);
    await page.goto(`${missions}/${ownMission}`);
    await expect(
      workspace.getByText(/Vous êtes le client de cette mission/),
    ).toBeVisible();
    await expect(
      workspace.getByRole("link", { name: "Envoyer une proposition" }),
    ).toHaveCount(0);

    await page.goto(proposals);
    await workspace
      .getByRole("navigation", { name: "Filtrer mes propositions" })
      .getByRole("link", { name: "En attente", exact: true })
      .click();
    await expect(
      workspace.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await captureServicesScreen(page, testInfo, folder, "03-mes-propositions");
    await workspace
      .getByRole("button", { name: "Retirer ma proposition" })
      .click();
    await page
      .getByRole("dialog", { name: "Retirer ma proposition" })
      .getByRole("button", { name: "Confirmer le retrait" })
      .click();
    await expect(
      workspace
        .getByRole("status")
        .filter({ hasText: "Votre proposition a été retirée." }),
    ).toBeVisible();
    await expect(
      workspace.getByRole("button", { name: "Retirer ma proposition" }),
    ).toHaveCount(0);

    const race = await Promise.all([
      supabase
        .from("service_proposals")
        .insert({
          request_id: raceMission,
          provider_id: profile,
          message: "Première soumission fictive.",
        })
        .select("id")
        .single(),
      supabase
        .from("service_proposals")
        .insert({
          request_id: raceMission,
          provider_id: profile,
          message: "Deuxième soumission fictive.",
        })
        .select("id")
        .single(),
    ]);
    expect(race.filter(({ error }) => error === null)).toHaveLength(1);
    expect(
      race.filter(({ error }) => error !== null).map(({ error }) => error.code),
    ).toEqual(["23505"]);
    const acceptedId = race.find(({ data }) => data)?.data.id;

    await page.goto(assigned);
    await expect(
      workspace.getByRole("heading", { name: "Aucune mission attribuée" }),
    ).toBeVisible();
    localSql(`begin;
      insert into public.commercial_agreements (proposal_id, agreed_by, commission_rate, payer_id, terms_version)
        values ('${acceptedId}', '${provider.id}', 0, '${client.id}', 'recette-fictive');
      insert into public.service_assignments (request_id, proposal_id, agreed_amount, assigned_by,
        assigned_at, started_at, expected_end_at, completion_status, status)
        values ('${raceMission}', '${acceptedId}', 100000, '${client.id}', '2026-12-16T10:00:00Z',
          '2030-01-08T10:00:00Z', '2030-01-10T10:00:00Z', 'PENDING', 'ASSIGNED');
      update public.service_proposals set status = 'ACCEPTED' where id = '${acceptedId}';
      update public.service_requests set status = 'ASSIGNED' where id = '${raceMission}';
      commit;`);
    await page.reload();
    await expect(
      workspace.getByRole("heading", { name: assignedTitle }),
    ).toBeVisible();
    await expect(workspace.getByText(/100\s000 FCFA/)).toBeVisible();
    await expect(
      workspace.locator('time[datetime="2026-12-16T10:00:00+00:00"]'),
    ).toBeVisible();
    await workspace.getByText("Détails de la mission", { exact: true }).click();
    await expect(
      workspace.getByText("Les supports de la formation.", { exact: true }),
    ).toBeVisible();
    await captureServicesScreen(page, testInfo, folder, "04-mes-missions");

    await page.goto(`${proposals}?statut=acceptees`);
    await expect(
      workspace.getByRole("heading", { name: assignedTitle }),
    ).toBeVisible();
    await workspace
      .getByRole("navigation", { name: "Filtrer mes propositions" })
      .getByRole("link", { name: "Retirées" })
      .click();
    await expect(
      workspace.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await page.goto(`${missions}/${raceMission}/proposition`);
    await expect(
      workspace.getByText("Cette mission n’est pas disponible", {
        exact: true,
      }),
    ).toBeVisible();

    await page.goto("/espace");
    const candidateSection = workspace.getByRole("region", {
      name: "Candidat",
      exact: true,
    });
    const providerSection = workspace.getByRole("region", {
      name: "Prestataire",
      exact: true,
    });
    const clientSection = workspace.getByRole("region", {
      name: "Client",
      exact: true,
    });
    await expect(
      candidateSection.getByRole("link", { name: /^Stages/ }),
    ).toHaveAttribute("href", "/stages");
    await expect(
      providerSection.getByRole("link", { name: /^Profil professionnel/ }),
    ).toHaveAttribute("href", "/profil#profil-professionnel");
    await expect(
      providerSection.getByRole("link", { name: /^Mes missions/ }),
    ).toHaveAttribute("href", assigned);
    await expect(
      clientSection.getByRole("link", { name: /^Déposer une demande/ }),
    ).toHaveAttribute("href", "/services/nouvelle-demande");
    await captureServicesScreen(page, testInfo, folder, "05-espace-multirole");
    await page.setViewportSize({ width: 390, height: 844 });
    await providerSection
      .getByRole("link", { name: /^Mes missions/ })
      .press("Enter");
    await expect(page).toHaveURL(assigned);

    await clientPage.goto("/connexion");
    await loginServiceAccount(clientPage, client);
    await expect(clientPage).toHaveURL("/espace");
    const clientWorkspace = clientPage.getByRole("main");
    await clientWorkspace
      .getByRole("link", { name: /^Missions attribuées/ })
      .click();
    await clientWorkspace
      .getByRole("link", { name: `Consulter ${assignedTitle}`, exact: true })
      .click();
    await expect(
      clientWorkspace.getByRole("heading", {
        name: "Attributions de la mission",
      }),
    ).toBeVisible();
    await expect(clientWorkspace.getByText(/100\s000 FCFA/)).toBeVisible();
    await clientPage.goto(`${proposals}/${proposalId}`);
    await expect(
      clientWorkspace.getByRole("heading", {
        name: "Accès réservé aux prestataires",
      }),
    ).toBeVisible();
    await expect(
      clientWorkspace.getByText(message, { exact: true }),
    ).toHaveCount(0);
  } finally {
    await second.close();
    localSql(`begin;
      delete from public.service_assignments where request_id in ${requestIds};
      delete from public.commercial_agreements where proposal_id in (select id from public.service_proposals where request_id in ${requestIds});
      delete from public.audit_logs where entity_type = 'SERVICE_PROPOSAL' and entity_id in
        (select id from public.service_proposals where request_id in ${requestIds});
      delete from public.service_proposals where request_id in ${requestIds};
      delete from public.service_requests where id in ${requestIds};
      commit;`);
  }
});
