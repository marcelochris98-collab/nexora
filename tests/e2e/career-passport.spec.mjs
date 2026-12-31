import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  localPublishableKey,
  localSql,
  localStorageServiceKey,
  localSupabaseUrl,
  makeTotp,
} from "../helpers/local-auth.mjs";
import {
  captureServicesScreen,
  createServiceAccount,
  loginServiceAccount,
} from "../helpers/services.mjs";

const passportPath = "/espace/carriere/passeport";

test("passeport professionnel, référence et visibilité publique", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(140_000);
  page.setDefaultTimeout(10_000);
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
  setupPassport();
  const visitor = await browser.newContext();
  const visitorPage = await visitor.newPage();

  function setupPassport() {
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
      insert into public.commercial_agreements (id, proposal_id, agreed_by, payer_id, commission_rate, terms_version) values
        ('${agreement}', '${proposal}', '${client.id}', '${client.id}', 12, 'recette');
      insert into public.service_assignments (id, request_id, proposal_id, agreed_amount, assigned_by, started_at, completed_at, completion_status, completion_confirmed_at, status) values
        ('${assignment}', '${mission}', '${proposal}', 150000, '${admin.id}', now() - interval '7 days', now(), 'CONFIRMED', now(), 'COMPLETED');
      commit;`);
  }

  try {
    // The client authors a reference from their passport.
    await page.goto(passportPath);
    await expect(page).toHaveURL(/\/connexion\?retour=/);
    await loginServiceAccount(page, client);
    await expect(page).toHaveURL(passportPath);
    const referencer = page.getByRole("region", {
      name: "Laisser une référence",
    });
    await expect(referencer).toBeVisible();
    await referencer
      .getByLabel("Appréciation professionnelle")
      .fill("Livraison soignée et délais respectés. Je recommande.");
    await referencer
      .getByRole("button", { name: "Envoyer ma référence" })
      .click();
    await expect(page.getByRole("status")).toHaveText(
      "Référence envoyée pour confirmation.",
    );
    expect(
      localSql(
        `select status from public.professional_references where assignment_id = '${assignment}'`,
      ),
    ).toBe("PENDING");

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
    await page.goto(`/admin/services/missions/${assignment}`);
    const reference = page.getByRole("region", {
      name: "Référence professionnelle",
    });
    await expect(reference).toBeVisible();
    await reference
      .getByRole("button", { name: "Confirmer la référence" })
      .click();
    await expect(
      reference.getByRole("button", { name: "Révoquer la référence" }),
    ).toBeVisible();
    expect(
      localSql(
        `select status from public.professional_references where assignment_id = '${assignment}'`,
      ),
    ).toBe("CONFIRMED");

    // The provider publishes the passport and the reference.
    await page.goto("/connexion");
    await loginServiceAccount(page, provider);
    await expect(page).toHaveURL("/espace");
    await page.goto(passportPath);
    await page
      .getByRole("button", { name: "Rendre mon passeport public" })
      .click();
    await expect(
      page.getByText("Ton passeport professionnel est désormais public."),
    ).toBeVisible();
    const visibilite = page.getByRole("region", {
      name: "Références professionnelles",
    });
    await visibilite
      .getByLabel("Visibilité de la référence")
      .selectOption("PUBLIC");
    await visibilite
      .getByRole("button", { name: "Enregistrer la visibilité" })
      .click();
    await expect(visibilite.getByText("Visibilité mise à jour.")).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s4-03",
      "passeport-prive",
      { checkImages: true },
    );

    // The public passport exposes only public information.
    const publicLink = page.getByRole("link", {
      name: "Voir mon profil public",
    });
    await expect(publicLink).toHaveAttribute(
      "href",
      /^\/professionnels\/p-[a-f0-9]{32}$/,
    );
    const publicUrl = await publicLink.evaluate((link) => link.href);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.copiedLink = text;
          },
        },
      });
    });
    await page
      .getByRole("button", { name: "Copier mon lien professionnel" })
      .click();
    await expect
      .poll(() => page.evaluate(() => window.copiedLink))
      .toBe(publicUrl);
    await visitorPage.goto(publicUrl);
    await expect(
      visitorPage.getByRole("heading", { name: /Titulaire/ }),
    ).toBeVisible();
    await expect(
      visitorPage.getByRole("region", { name: "Références professionnelles" }),
    ).toContainText("Livraison soignée et délais respectés.");
    await expect(
      visitorPage.getByRole("region", { name: "Identité professionnelle" }),
    ).toContainText("Designer de recette");
    await captureServicesScreen(
      visitorPage,
      testInfo,
      "recette-s4-03",
      "passeport-public",
      { checkImages: true },
    );

    await page
      .getByRole("button", { name: "Rendre mon passeport privé" })
      .click();
    await expect(
      page.getByText("Ton passeport professionnel est de nouveau privé."),
    ).toBeVisible();
    await visitorPage.reload();
    await expect(
      visitorPage.getByRole("heading", { name: "404" }),
    ).toBeVisible();
    await expect(visitorPage.getByText("Designer de recette")).toHaveCount(0);
  } finally {
    await visitor.close();
    const storage = createClient(
      localSupabaseUrl,
      localStorageServiceKey(),
      settings,
    );
    const paths = JSON.parse(
      localSql(
        `select jsonb_build_object('career-portfolio', coalesce((select jsonb_agg(name) from storage.objects where bucket_id = 'career-portfolio' and split_part(name, '/', 1) in ('${client.id}', '${provider.id}')), '[]'), 'professional-documents', coalesce((select jsonb_agg(name) from storage.objects where bucket_id = 'professional-documents' and split_part(name, '/', 1) in ('${client.id}', '${provider.id}')), '[]'))`,
      ),
    );
    for (const [bucket, files] of Object.entries(paths)) {
      for (const path of files)
        await storage.storage.from(bucket).remove([path]);
    }
    localSql(`begin;
      delete from public.professional_references where assignment_id = '${assignment}';
      delete from public.service_assignments where id = '${assignment}';
      delete from public.commercial_agreements where id = '${agreement}';
      delete from public.service_proposals where id = '${proposal}';
      delete from public.service_requests where id = '${mission}';
      delete from public.professional_profiles where id in ('${providerProfileId}', '${clientProfileId}');
      delete from public.user_roles where user_id = '${admin.id}' and role_id in (select id from public.roles where code = 'ADMIN');
      commit;`);
  }
});
