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

test("Commission et règlements externes", async ({ page }, testInfo) => {
  page.setDefaultTimeout(10000);
  const settings = { auth: { persistSession: false, autoRefreshToken: false } };
  const supabase = createClient(
    localSupabaseUrl,
    localPublishableKey(),
    settings,
  );
  const client = await createServiceAccount(supabase, "CLIENT", "Client");
  const provider = await createServiceAccount(
    supabase,
    "PROVIDER",
    "Titulaire",
  );
  const admin = await createServiceAccount(supabase, "CANDIDATE", "Admin");
  const providerProfileId = randomUUID();
  const clientProfileId = randomUUID();
  const mission = randomUUID();
  const proposal = randomUUID();
  const agreement = randomUUID();
  const assignment = randomUUID();
  const title = `Mission référencée fictive ${randomUUID().slice(0, 8)}`;
  localSql(`begin;
      insert into public.user_roles (user_id, role_id) select '${admin.id}', id from public.roles where code = 'ADMIN';
      insert into public.professional_profiles (id, user_id, headline, availability, visibility) values
        ('${providerProfileId}', '${provider.id}', 'Designer de recette', 'Disponible', 'PRIVATE'),
        ('${clientProfileId}', '${client.id}', 'Client professionnel fictif', 'Disponible', 'PRIVATE');
      insert into public.service_requests (id, client_id, category_id, title, description, work_mode, status) values
        ('${mission}', '${client.id}', '10000000-0000-0000-0000-000000000011', '${title}', 'Description publique fictive.', 'REMOTE', 'OPEN');
      insert into public.service_proposals (id, request_id, provider_id, message, status) values
        ('${proposal}', '${mission}', '${providerProfileId}', 'Proposition fictive.', 'ACCEPTED');
      update public.service_requests set status = 'COMPLETED' where id = '${mission}';
      insert into public.commercial_agreements (id, proposal_id, agreed_by, payer_id, commission_rate, terms_version, agreed_at) values
        ('${agreement}', '${proposal}', '${client.id}', '${client.id}', 15, 'recette',now()-interval '8 days');
      insert into public.service_assignments (id, request_id, proposal_id, agreed_amount, assigned_by, started_at, completed_at, completion_status, completion_confirmed_at, status) values
        ('${assignment}', '${mission}', '${proposal}', 150000, '${admin.id}', now() - interval '7 days', now(), 'CONFIRMED', now(), 'COMPLETED');
      commit;`);
  try {
    // The administrator confirms the reference (MFA).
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
      page
        .getByRole("status")
        .filter({ hasText: "Accès administratif confirmé." }),
    ).toBeVisible();

    const path = "/admin/commissions";
    await page.getByRole("link", { name: "Commissions et règlements" }).click();
    await expect(
      page.getByRole("link", { name: new RegExp(title) }),
    ).toBeVisible();
    await captureServicesScreen(page, testInfo, "recette-s4-05", "commissions");
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await page.getByLabel("Échéance (Douala)").fill("2030-01-01T09:00");
    await page.getByRole("button", { name: "Créer la commission" }).click();
    const amount = page.getByLabel("Montant reçu (XAF)");
    await expect(amount).toHaveAttribute("max", "22500");
    const paidAt = new Date(Date.now() + 3600000 - 60000)
      .toISOString()
      .slice(0, 16);
    for (const value of ["5000", "17500"]) {
      await amount.fill(value);
      await page.getByLabel("Moyen de règlement").fill("Virement fictif");
      await page
        .getByLabel("Référence externe facultative")
        .fill(assignment + "-" + value);
      await page.getByLabel("Date du règlement").fill(paidAt);
      await page
        .getByRole("button", { name: "Enregistrer le règlement" })
        .click();
      await expect(
        page.getByRole("region", { name: "Historique des règlements" }),
      ).toContainText(assignment + "-" + value);
      if (value === "5000") {
        await expect(amount).toHaveAttribute("max", "17500");
        await captureServicesScreen(page, testInfo, "recette-s4-05", "partiel");
      }
    }
    await expect(amount).toHaveCount(0);
    await expect(page.getByText(/Réglée ·/)).toBeVisible();
    await captureServicesScreen(page, testInfo, "recette-s4-05", "solde");
    await page.goto(path + "?status=PAID");
    await expect(
      page.getByRole("link", { name: new RegExp(title) }),
    ).toBeVisible();
  } finally {
    localSql(`begin;
 delete from public.payment_records where commission_id in (select id from public.commissions where assignment_id='${assignment}');
 delete from public.commissions where assignment_id='${assignment}';
      delete from public.service_assignments where id = '${assignment}';
      delete from public.commercial_agreements where id = '${agreement}';
      delete from public.service_proposals where id = '${proposal}';
      delete from public.service_requests where id = '${mission}';
      delete from public.professional_profiles where id in ('${providerProfileId}', '${clientProfileId}');
      delete from public.user_roles where user_id = '${admin.id}' and role_id in (select id from public.roles where code = 'ADMIN');
      commit;`);
  }
});
