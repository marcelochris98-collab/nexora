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

test("Prospection privée et relances", async ({ page }, testInfo) => {
  page.setDefaultTimeout(10000);
  const db = createClient(localSupabaseUrl, localPublishableKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = await createServiceAccount(db, "CANDIDATE", "Admin");
  const contact = "Contact fictif " + randomUUID().slice(0, 8);
  const path = "/admin/prospects";
  localSql(
    `insert into public.user_roles (user_id,role_id) select '${admin.id}',id from public.roles where code='ADMIN'`,
  );
  try {
    await page.goto(path);
    await expect(page).toHaveURL(/connexion/);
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

    await page.getByRole("link", { name: "Prospection commerciale" }).click();
    await page.getByRole("link", { name: "Nouveau prospect" }).click();
    await page.getByLabel("Interlocuteur").fill(contact);
    await page
      .getByLabel("E-mail", { exact: true })
      .fill("prospect@example.test");
    await captureServicesScreen(page, testInfo, "recette-s4-04", "creation");
    await page.getByRole("button", { name: "Créer le prospect" }).click();
    await expect(page.getByRole("heading", { name: contact })).toBeVisible();
    await page
      .getByRole("combobox", { name: "Étape" })
      .selectOption("CONTACTED");
    await page.getByRole("textbox", { name: "Activité" }).fill("Appel");
    await page.getByLabel("Accord de suivi").selectOption("yes");
    await page.getByLabel("Prochaine relance").fill("2025-03-01T11:00");
    await page.getByLabel("Résultat").fill("Rendez-vous fictif");
    await page.getByRole("button", { name: "Enregistrer le suivi" }).click();
    await expect(
      page.getByRole("region", { name: "Historique" }),
    ).toContainText("Rendez-vous fictif");
    await captureServicesScreen(page, testInfo, "recette-s4-04", "suivi");
    await page.getByRole("link", { name: "Tous les prospects" }).click();
    await page
      .getByRole("combobox", { name: "Étape" })
      .selectOption("CONTACTED");
    await page.getByLabel("Relances échues").check();
    await page.getByRole("button", { name: "Filtrer" }).click();
    await expect(page).toHaveURL(/due=1/);
    await expect(
      page.getByRole("link", { name: new RegExp(contact) }),
    ).toContainText("11:00");
    await captureServicesScreen(page, testInfo, "recette-s4-04", "liste");
  } finally {
    localSql(`begin;
 delete from public.prospect_activities where prospect_id in (select id from public.commercial_prospects where owner_id='${admin.id}');
 delete from public.commercial_prospects where owner_id='${admin.id}';
 delete from public.user_roles where user_id='${admin.id}' and role_id in (select id from public.roles where code='ADMIN');
 commit;`);
  }
});
