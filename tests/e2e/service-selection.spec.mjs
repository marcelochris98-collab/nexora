import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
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

const folder = "recette-s3-05";
const requests = "/admin/services/demandes";
const database = promisify(execFile);

function concurrentAssignment(admin, mission, proposal, agreement) {
  return database("docker", [
    "exec",
    "supabase_db_nexora",
    "psql",
    "-U",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
    "-v",
    "VERBOSITY=verbose",
    "-At",
    "-c",
    `begin;
    set local role authenticated;
    select set_config('request.jwt.claim.sub', '${admin}', true);
    select set_config('request.jwt.claims', '{"aal":"aal2"}', true);
    select public.assign_service_mission('${mission}', '${proposal}', '${agreement}', 20000);
    select pg_sleep(1);
    commit;`,
  ]);
}

test("présélection, accord vérifié, attribution et concurrence", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(140_000);
  page.setDefaultTimeout(10_000);
  const supabase = createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const client = await createServiceAccount(supabase, "CLIENT", "Client");
  const provider = await createServiceAccount(
    supabase,
    "PROVIDER",
    "Prestataire",
  );
  const admin = await createServiceAccount(supabase, "CANDIDATE", "Admin");
  const mission = randomUUID();
  const raceMission = randomUUID();
  const alt = randomUUID();
  const another = randomUUID();
  const providerProfiles = Array.from({ length: 3 }, () => randomUUID());
  const candidates = Array.from({ length: 5 }, () => randomUUID());
  const agreements = [randomUUID(), randomUUID()];
  const title = `Mission de sélection fictive ${randomUUID().slice(0, 8)}`;
  const comparison = `${requests}/${mission}/propositions`;
  const scope = `('${mission}', '${raceMission}')`;
  const workspace = page.getByRole("main");
  const visitor = await browser.newContext();
  const participant = await visitor.newPage();

  try {
    localSql(`begin;
      insert into public.user_roles (user_id, role_id) select '${admin.id}', id from public.roles where code = 'ADMIN';
      insert into auth.users (id, email_confirmed_at) values ('${alt}', now()), ('${another}', now());
      insert into public.profiles (id, first_name, last_name, status) values
        ('${alt}', 'Autre prestataire', 'Fictif', 'ACTIVE'), ('${another}', 'Troisième prestataire', 'Fictif', 'ACTIVE');
      insert into public.user_roles (user_id, role_id)
        select account.id, role.id from public.profiles account cross join public.roles role
        where account.id in ('${alt}', '${another}') and role.code = 'PROVIDER';
      insert into public.professional_profiles (id, user_id, headline, availability, visibility) values
        ('${providerProfiles[0]}', '${provider.id}', 'Formation professionnelle', 'En semaine', 'PRIVATE'),
        ('${providerProfiles[1]}', '${alt}', 'Consultant en formation', 'En semaine', 'PRIVATE'),
        ('${providerProfiles[2]}', '${another}', 'Animation d’ateliers', 'En semaine', 'PRIVATE');
      insert into public.profile_skills (profile_id, skill_id) values ('${providerProfiles[0]}', '10000000-0000-0000-0000-000000000033');
      insert into public.professional_experiences (profile_id, organization_name, position, description, started_on, ended_on)
      values ('${providerProfiles[0]}', 'Organisation fictive', 'Intervenant en formation', 'Expérience de recette.', '2021-06-01', '2023-06-01');
      insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status, published_at) values
        ('${mission}', '${client.id}', '10000000-0000-0000-0000-000000000011', '${title}', 'Former une équipe fictive.', 'REMOTE', 'OPEN', now()),
        ('${raceMission}', '${client.id}', '10000000-0000-0000-0000-000000000011', 'Mission concurrente de recette', 'Former une seconde équipe.', 'REMOTE', 'OPEN', now());
      insert into public.service_proposals (id, request_id, provider_id, message, proposed_amount, estimated_duration_days, status) values
        ('${candidates[0]}', '${mission}', '${providerProfiles[0]}', 'Proposition fictive avec atelier et supports.', 95000, 3, 'PENDING'),
        ('${candidates[1]}', '${mission}', '${providerProfiles[1]}', 'Autre proposition de recette.', 85000, 2, 'PENDING'),
        ('${candidates[2]}', '${mission}', '${providerProfiles[2]}', 'Troisième proposition de recette.', 90000, 4, 'PENDING'),
        ('${candidates[3]}', '${raceMission}', '${providerProfiles[0]}', 'Première candidature concurrente.', 20000, 1, 'PENDING'),
        ('${candidates[4]}', '${raceMission}', '${providerProfiles[1]}', 'Seconde candidature concurrente.', 20000, 1, 'PENDING');
      insert into public.commercial_agreements (id, proposal_id, agreed_by, payer_id, commission_rate, terms_version) values
        ('${agreements[0]}', '${candidates[3]}', '${provider.id}', '${client.id}', 1.5, 'recette-concurrence'),
        ('${agreements[1]}', '${candidates[4]}', '${alt}', '${client.id}', 1.5, 'recette-concurrence');
      commit;`);

    await page.goto("/connexion");
    await loginServiceAccount(page, admin);
    await expect(page).toHaveURL("/admin");
    await page
      .getByRole("button", { name: "Configurer la double authentification" })
      .click();
    const setup = page.locator("#mfa-setup-key");
    await expect(setup).toBeVisible();
    await page
      .getByLabel("Code de l’application")
      .fill(makeTotp(await setup.textContent()));
    await page.getByRole("button", { name: "Confirmer le code" }).click();
    await expect(
      workspace
        .getByRole("status")
        .filter({ hasText: "Accès administratif confirmé." }),
    ).toBeVisible();
    await workspace
      .getByRole("link", { name: "Modérer les demandes de prestations" })
      .click();
    await workspace.getByLabel("Rechercher par intitulé").fill(title);
    await workspace
      .getByRole("button", { name: "Rechercher", exact: true })
      .click();
    await workspace
      .getByRole("link", { name: `Ouvrir ${title}`, exact: true })
      .click();
    await workspace
      .getByRole("link", { name: "Comparer les propositions", exact: true })
      .click();
    await expect(page).toHaveURL(comparison);
    const winner = workspace.locator(`article[id="${candidates[0]}"]`);
    const other = workspace.locator(`article[id="${candidates[1]}"]`);
    const third = workspace.locator(`article[id="${candidates[2]}"]`);
    await expect(
      winner.getByText("Proposition fictive avec atelier et supports.", {
        exact: true,
      }),
    ).toBeVisible();
    await winner.getByText("Profil professionnel", { exact: true }).click();
    await expect(
      winner.getByText("Intervenant en formation · Organisation fictive", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      winner.getByText("Gestion agile (démo)", { exact: true }),
    ).toBeVisible();
    await captureServicesScreen(page, testInfo, folder, "01-comparaison");

    await winner
      .getByRole("button", { name: "Présélectionner", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Présélectionner" })
      .getByRole("button", { name: "Confirmer la présélection" })
      .click();
    await expect(
      winner.getByText("Présélectionnée", { exact: true }),
    ).toBeVisible();
    await third
      .getByRole("button", { name: "Présélectionner", exact: true })
      .click();
    await page
      .getByRole("dialog", { name: "Présélectionner" })
      .getByRole("button", { name: "Confirmer la présélection" })
      .click();
    await expect(
      third.getByText("Présélectionnée", { exact: true }),
    ).toBeVisible();
    await winner
      .getByRole("button", { name: "Retirer de la présélection" })
      .click();
    await page
      .getByRole("dialog", { name: "Retirer de la présélection" })
      .getByRole("button", { name: "Confirmer le retrait" })
      .click();
    await expect(winner.getByText("En attente", { exact: true })).toBeVisible();
    await other.getByRole("button", { name: "Rejeter la proposition" }).click();
    const rejection = page.getByRole("dialog", {
      name: "Rejeter la proposition",
    });
    await rejection
      .getByLabel("Motif obligatoire")
      .fill("Motif fictif de recette.");
    await rejection.getByRole("button", { name: "Confirmer le rejet" }).click();
    await expect(other.getByText("Rejetée", { exact: true })).toBeVisible();

    await page.goto("/admin/services/preselections");
    await expect(
      workspace.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await captureServicesScreen(page, testInfo, folder, "02-preselections");
    await workspace
      .getByRole("link", {
        name: `Comparer les propositions de ${title}`,
        exact: true,
      })
      .click();
    await expect(
      winner.getByRole("button", { name: "Attribuer la mission" }),
    ).toHaveCount(0);
    await winner.getByRole("button", { name: "Consigner un accord" }).click();
    const consent = page.getByRole("dialog", { name: "Consigner un accord" });
    await consent
      .getByRole("combobox", { name: "Signataire", exact: true })
      .selectOption("PROVIDER");
    await consent
      .getByRole("combobox", { name: "Payeur de la commission" })
      .selectOption("CLIENT");
    await consent
      .getByLabel("Date de l’accord", { exact: true })
      .fill("2026-01-03");
    await consent.getByLabel("Heure de l’accord (Douala)").fill("12:30");
    await consent.getByLabel("Taux convenu (%)").fill("12,5");
    await consent.getByLabel("Version des conditions").fill("recette-locale");
    await consent.getByRole("checkbox").check();
    await consent.getByLabel(/Preuve de l’accord/).setInputFiles({
      name: "preuve-fictive.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\nDocument fictif de recette.\n%%EOF\n"),
    });
    await consent.getByRole("button", { name: "Enregistrer l’accord" }).click();
    await expect(
      winner.getByRole("heading", { name: "Accord commercial" }),
    ).toBeVisible();
    const proof = await winner
      .getByRole("link", { name: "Télécharger la preuve" })
      .getAttribute("href");
    expect((await page.request.get(proof)).ok()).toBe(true);

    await winner.getByRole("button", { name: "Attribuer la mission" }).click();
    const assignment = page.getByRole("dialog", {
      name: "Attribuer la mission",
    });
    await expect(
      assignment.getByText("Accord commercial enregistré", { exact: true }),
    ).toBeVisible();
    await assignment.getByLabel("Montant convenu (FCFA)").fill("100000");
    await assignment.getByLabel("Début prévu (facultatif)").fill("2030-01-08");
    await assignment.getByLabel("Fin prévue (facultative)").fill("2030-01-10");
    await page.screenshot({
      path: testInfo.outputPath(folder, "03-dialogue-attribution.png"),
      animations: "disabled",
    });
    await assignment
      .getByRole("button", { name: "Confirmer l’attribution" })
      .click();
    await expect(
      workspace
        .getByRole("status")
        .filter({ hasText: "La mission a été attribuée." }),
    ).toBeVisible();
    await expect(winner.getByText("Acceptée", { exact: true })).toBeVisible();
    await expect(third.getByText("Rejetée", { exact: true })).toBeVisible();

    await page.goto("/admin/services/attributions");
    const card = workspace.getByRole("listitem").filter({ hasText: title });
    await expect(card.getByText(/100\s000 FCFA/)).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      folder,
      "04-missions-attribuees",
    );
    await page.goto(`${requests}/${mission}`);
    await expect(
      workspace.getByText("Publiée → Attribuée", { exact: true }),
    ).toBeVisible();

    await participant.goto("/connexion");
    await loginServiceAccount(participant, provider);
    await expect(participant).toHaveURL("/espace");
    await participant.goto("/espace/mes-missions");
    await expect(
      participant.getByRole("heading", { name: title }),
    ).toBeVisible();
    await visitor.clearCookies();
    await participant.goto("/connexion");
    await loginServiceAccount(participant, client);
    await expect(participant).toHaveURL("/espace");
    await participant.goto(`/espace/mes-demandes/${mission}`);
    await expect(
      participant.getByRole("heading", { name: "Attributions de la mission" }),
    ).toBeVisible();
    await participant.goto(`/services/missions/${mission}`);
    await expect(
      participant.getByText("Cette mission n’est pas disponible", {
        exact: true,
      }),
    ).toBeVisible();

    const race = await Promise.allSettled([
      concurrentAssignment(admin.id, raceMission, candidates[3], agreements[0]),
      concurrentAssignment(admin.id, raceMission, candidates[4], agreements[1]),
    ]);
    expect(race.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const refused = race.find(({ status }) => status === "rejected");
    expect(refused.reason.stderr).toContain("23514");
    expect(
      localSql(
        `select count(*) from public.service_assignments where request_id = '${raceMission}'`,
      ),
    ).toBe("1");
    expect(
      localSql(
        `select string_agg(status, ',' order by status) from public.service_proposals where request_id = '${raceMission}'`,
      ),
    ).toBe("ACCEPTED,REJECTED");
  } finally {
    await visitor.close();
    const proof = localSql(
      `select evidence_path from public.commercial_agreements where proposal_id = '${candidates[0]}'`,
    );
    localSql(`begin;
      delete from public.audit_logs where entity_id in ${scope}
        or entity_id in (select id from public.service_assignments where request_id in ${scope})
        or entity_id in (select id from public.commercial_agreements where proposal_id in (select id from public.service_proposals where request_id in ${scope}))
        or entity_id in (select id from public.service_proposals where request_id in ${scope});
      delete from public.service_status_history where request_id in ${scope};
      delete from public.service_assignments where request_id in ${scope};
      delete from public.commercial_agreements where proposal_id in (select id from public.service_proposals where request_id in ${scope});
      delete from public.service_shortlists where request_id in ${scope};
      delete from public.service_proposals where request_id in ${scope};
      delete from public.service_requests where id in ${scope};
      delete from public.professional_experiences where profile_id = '${providerProfiles[0]}';
      delete from public.professional_profiles where id in ('${providerProfiles[0]}', '${providerProfiles[1]}', '${providerProfiles[2]}');
      delete from public.user_roles where user_id = '${admin.id}' and role_id in (select id from public.roles where code = 'ADMIN');
      commit;`);
    if (proof)
      await supabase.storage.from("commercial-agreements").remove([proof]);
  }
});
