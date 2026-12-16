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

const catalog = "/services/missions";
const category = "demo-design";
const city = "10000000-0000-0000-0000-000000000021";

function createMissions() {
  const owner = randomUUID();
  const publicId = randomUUID();
  const closedId = randomUUID();
  const tag = randomUUID().replaceAll("-", "").slice(0, 16);
  const title = `Mission fictive ${tag} — Cartographie`;
  const description = `Préparer un relevé topographique. Référence fictive toporef${tag}.`;
  localSql(`begin;
    insert into auth.users (id, email_confirmed_at) values ('${owner}', now());
    insert into public.profiles (id, first_name, last_name, phone, status)
      values ('${owner}', 'Personne', 'Privée Fictive', '+237600000003', 'ACTIVE');
    insert into public.service_requests (
      id, client_id, category_id, location_id, title, description, expected_deliverables,
      budget_min, budget_max, deadline, work_mode, beginner_accepted, status, published_at
    )
    values
      ('${publicId}', '${owner}', '10000000-0000-0000-0000-000000000012', '${city}',
        '${title}', '${description}', 'Une carte et sa notice.', 0, 0, '2030-01-01', 'ONSITE', true, 'OPEN', now()),
      ('${closedId}', '${owner}', '10000000-0000-0000-0000-000000000012', '${city}',
        'Mission fictive non publiée ${tag}', 'Demande fictive en vérification.', null, null, null, null, 'REMOTE', null, 'SUBMITTED', null);
    insert into public.service_requests (client_id, category_id, title, description, work_mode, status, published_at)
      select '${owner}', '10000000-0000-0000-0000-000000000012', 'Mission fictive ${tag} ' || entry,
        'Description de recette du catalogue Services.', 'REMOTE', 'OPEN', now() - entry * interval '1 minute'
      from generate_series(1, 12) entry;
    commit;`);
  return { owner, publicId, closedId, tag, title, description };
}

test("catalogue Services public, recherche, filtres, détail et accès", async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(150_000);
  page.setDefaultTimeout(8_000);
  const { owner, publicId, closedId, tag, title, description } =
    createMissions();
  const detail = `${catalog}/${publicId}`;
  try {
    await page.goto("/");
    const main = page.getByRole("main");
    await expect(
      main.getByRole("link", { name: "Voir les missions", exact: true }),
    ).toHaveAttribute("href", catalog);
    await expect(
      main.getByRole("link", { name: "Déposer une demande", exact: true }),
    ).toHaveAttribute("href", "/services/nouvelle-demande");
    await expect(
      main.getByRole("link", { name: "Accéder à Nexora Services" }),
    ).toHaveAttribute("href", "/services");
    await page
      .getByRole("navigation", { name: "Navigation principale", exact: true })
      .getByRole("link", { name: "Services", exact: true })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Vos compétences créent des opportunités.",
      }),
    ).toBeVisible();
    const home = page.getByRole("main");
    await expect(
      home.getByRole("link", { name: "Trouver une mission", exact: true }),
    ).toHaveAttribute("href", catalog);
    await expect(
      home.getByRole("link", { name: "Créer un compte", exact: true }),
    ).toHaveAttribute("href", "/inscription");
    await expect(
      home.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-03",
      "01-accueil-services",
    );
    await home
      .getByRole("link", { name: "Déposer une demande", exact: true })
      .click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/connexion" &&
        url.searchParams.get("retour") === "/services/nouvelle-demande",
    );
    await page.goto("/services");
    await page
      .getByRole("link", { name: "Design (démo)", exact: true })
      .click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === catalog &&
        url.searchParams.get("categorie") === category,
    );

    const keyword = page.getByLabel("Rechercher une mission");
    const search = page.getByRole("button", {
      name: "Rechercher",
      exact: true,
    });
    await keyword.fill(tag);
    await search.click();
    await expect(
      page.getByRole("heading", { name: "13 missions", exact: true }),
    ).toBeVisible();
    const results = page.getByRole("region", {
      name: "13 missions",
      exact: true,
    });
    await expect(results.getByRole("article")).toHaveCount(12);
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-03",
      "02-catalogue",
    );
    await page.getByRole("link", { name: "Suivante", exact: true }).click();
    await expect(page).toHaveURL(
      (url) =>
        url.searchParams.get("page") === "2" &&
        url.searchParams.get("q") === tag,
    );
    await expect(results.getByRole("article")).toHaveCount(1);
    await page.getByLabel("Trier par").selectOption("deadline");
    await search.click();
    await expect(page).toHaveURL(
      (url) =>
        !url.searchParams.has("page") &&
        url.searchParams.get("tri") === "deadline",
    );
    await expect(results.getByRole("heading", { level: 3 }).first()).toHaveText(
      title,
    );
    const descriptionQuery = `relevé topographique toporef${tag}`;
    await keyword.fill(descriptionQuery);
    await search.click();
    await expect(page).toHaveURL(
      (url) => url.searchParams.get("q") === descriptionQuery,
    );
    await expect(
      page.getByRole("heading", { name: "1 mission", exact: true }),
    ).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await keyword.fill(tag);
    await search.click();
    await expect(
      page.getByRole("heading", { name: "13 missions", exact: true }),
    ).toBeVisible();
    const filters = page.getByRole("button", { name: "Filtres", exact: true });
    await filters.press("Enter");
    const drawer = page.getByRole("dialog", { name: "Filtrer les missions" });
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    await filters.click();
    await drawer
      .getByRole("combobox", { name: "Ville", exact: true })
      .selectOption(city);
    await drawer
      .getByRole("combobox", { name: "Mode de travail" })
      .selectOption("ON_SITE");
    await drawer
      .getByRole("spinbutton", { name: "Budget max. (FCFA)" })
      .fill("0");
    await drawer
      .getByRole("combobox", { name: "Acceptation des débutants" })
      .selectOption("yes");
    await page.screenshot({
      path: testInfo.outputPath("recette-s3-03", "04-filtres-390x844.png"),
      animations: "disabled",
    });
    await drawer.getByRole("button", { name: "Appliquer les filtres" }).click();
    await expect(page).toHaveURL(
      (url) =>
        url.searchParams.get("budget-max") === "0" &&
        url.searchParams.get("ville") === city,
    );
    await expect(
      page.getByRole("heading", { name: "1 mission", exact: true }),
    ).toBeVisible();
    await expect(page.getByText("0 FCFA", { exact: true })).toBeVisible();
    await page
      .getByRole("link", { name: `Voir la mission ${title}`, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    await expect(main.getByText(description, { exact: true })).toBeVisible();
    await expect(
      main.getByText("Une carte et sa notice.", { exact: true }),
    ).toBeVisible();
    await expect(main.getByText("+237600000003", { exact: true })).toHaveCount(
      0,
    );
    await expect(
      main.getByText("Personne Privée Fictive", { exact: true }),
    ).toHaveCount(0);
    await captureServicesScreen(
      page,
      testInfo,
      "recette-s3-03",
      "03-detail-mission",
    );
    await page.getByRole("link", { name: "Retour aux missions" }).click();
    await expect(page).toHaveURL(catalog);
    await page.goto(`${catalog}?q=${tag}&mode=REMOTE`);
    await filters.click();
    await drawer
      .getByRole("link", { name: "Réinitialiser les filtres" })
      .click();
    await expect(page).toHaveURL(catalog);
    await page.goto(`${catalog}/${closedId}`);
    await expect(
      main.getByText("Cette mission n’est pas disponible", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Envoyer une proposition" }),
    ).toHaveCount(0);

    const supabase = createClient(localSupabaseUrl, localPublishableKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const candidate = await createServiceAccount(
      supabase,
      "CANDIDATE",
      "Candidat",
    );
    await page.goto(detail);
    await page.getByRole("link", { name: "Envoyer une proposition" }).click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/connexion" &&
        url.searchParams.get("retour") === `${detail}?proposition=1`,
    );
    await loginServiceAccount(page, candidate);
    await expect(page).toHaveURL(`${detail}?proposition=1`);
    await expect(
      main.getByText(/réservé aux comptes disposant du rôle Prestataire/),
    ).toBeVisible();
    await page.goto("/services/nouvelle-demande");
    await expect(
      page.getByRole("heading", { name: "Accès réservé aux clients" }),
    ).toBeVisible();

    const provider = await createServiceAccount(
      supabase,
      "PROVIDER",
      "Prestataire",
    );
    await context.clearCookies();
    await page.goto(
      `/connexion?${new URLSearchParams({ retour: `${detail}?proposition=1` })}`,
    );
    await loginServiceAccount(page, provider);
    await expect(
      page.getByRole("link", { name: "Compléter mon profil" }),
    ).toHaveAttribute("href", "/profil");
    localSql(`insert into public.professional_profiles (user_id, headline, availability, visibility)
      values ('${provider.id}', 'Profil fictif de recette', 'AVAILABLE', 'PRIVATE')`);
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Envoyer une proposition" }),
    ).toBeDisabled();
    await expect(
      main.getByText(
        "L’envoi des propositions sera disponible prochainement.",
        { exact: true },
      ),
    ).toBeVisible();
  } finally {
    localSql(`begin;
      delete from public.service_requests where client_id = '${owner}';
      delete from public.profiles where id = '${owner}';
      delete from auth.users where id = '${owner}';
      commit;`);
  }
});
