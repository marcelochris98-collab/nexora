import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  localPublishableKey,
  localSql,
  localStorageServiceKey,
  localSupabaseUrl,
} from "../helpers/local-auth.mjs";
import {
  captureServicesScreen,
  createServiceAccount,
  loginServiceAccount,
} from "../helpers/services.mjs";

const profilePath = "/espace/carriere/profil";
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aGtkAAAAASUVORK5CYII=",
  "base64",
);
const pdf = Buffer.from("%PDF-1.4\n% Document fictif Career\n%%EOF");

test("profil Career, parcours déclaré et fichiers privés", async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const settings = { auth: { persistSession: false, autoRefreshToken: false } };
  const supabase = createClient(
    localSupabaseUrl,
    localPublishableKey(),
    settings,
  );
  const owner = await createServiceAccount(supabase, "CANDIDATE", "Titulaire");
  const visitor = await createServiceAccount(supabase, "CANDIDATE", "Visiteur");
  const otherContext = await browser.newContext();

  try {
    await page.goto(profilePath);
    await expect(page).toHaveURL(/\/connexion\?retour=/);
    await loginServiceAccount(page, owner);
    await expect(page).toHaveURL(profilePath);
    await expect(page.getByText(/Enregistre ton profil/)).toBeVisible();

    const info = page.getByRole("region", {
      name: "Informations professionnelles",
    });
    await info.getByLabel("Titre professionnel").fill("Designer de recette");
    await info.getByLabel("Domaine professionnel").fill("Conception numérique");
    await info
      .getByLabel("Présentation")
      .fill("Description exclusivement fictive.");
    await info
      .getByLabel("Localité")
      .selectOption({ label: "Ville fictive A" });
    await info.getByLabel("Disponibilité professionnelle").fill("Disponible");
    await info.getByRole("button", { name: "Enregistrer mon profil" }).click();
    await expect(
      info.getByText("Informations professionnelles enregistrées."),
    ).toBeVisible();
    expect(
      localSql(
        `select count(*) from public.professional_profiles where user_id = '${owner.id}'`,
      ),
    ).toBe("1");

    const skills = page.getByRole("region", {
      name: "Compétences",
      exact: true,
    });
    await skills.getByLabel("Rechercher une compétence").fill("agile");
    await skills
      .getByRole("button", { name: "Rechercher", exact: true })
      .click();
    await skills
      .getByRole("button", { name: "Ajouter Gestion agile (démo)" })
      .click();
    await expect(
      skills.getByRole("button", { name: "Retirer Gestion agile (démo)" }),
    ).toBeVisible();

    const educations = page.getByRole("region", {
      name: "Formations",
      exact: true,
    });
    await educations
      .getByText("Ajouter une formation", { exact: true })
      .click();
    await educations.getByLabel("Établissement").fill("Institut fictif");
    await educations.getByLabel("Diplôme").fill("Diplôme de recette");
    await educations.getByLabel("Date de début").fill("2023-10-01");
    await educations.getByLabel("Date de fin").fill("2022-07-01");
    await educations
      .getByRole("button", { name: "Ajouter", exact: true })
      .click();
    await expect(educations.getByRole("alert")).toContainText(
      "après son début",
    );
    await educations.getByLabel("Date de fin").fill("2024-07-01");
    await educations
      .getByRole("button", { name: "Ajouter", exact: true })
      .click();
    await expect(
      educations.getByRole("heading", { name: "Diplôme de recette" }),
    ).toBeVisible();
    await educations
      .getByText("Modifier · Diplôme de recette", { exact: true })
      .click();
    await educations
      .locator("li")
      .getByLabel("Diplôme")
      .fill("Diplôme de recette modifié");
    await educations
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(
      educations.getByRole("heading", { name: "Diplôme de recette modifié" }),
    ).toBeVisible();

    const experiences = page.getByRole("region", {
      name: "Expériences",
      exact: true,
    });
    await experiences
      .getByText("Ajouter une expérience", { exact: true })
      .click();
    await experiences.getByLabel("Organisation").fill("Organisation fictive");
    await experiences.getByLabel("Poste occupé").fill("Responsable de recette");
    await experiences.getByLabel("Date de début").fill("2024-08-01");
    await experiences.getByLabel(/Poste actuel/).check();
    await experiences
      .getByRole("button", { name: "Ajouter", exact: true })
      .click();
    await expect(experiences.getByText(/Aujourd’hui/)).toBeVisible();

    const portfolio = page.getByRole("region", {
      name: "Portfolio",
      exact: true,
    });
    await portfolio.getByText("Ajouter un projet", { exact: true }).click();
    await portfolio.getByLabel("Nom du projet").fill("Projet fictif privé");
    await portfolio
      .getByLabel("Lien du projet")
      .fill("https://example.test/projet");
    await portfolio.getByLabel(/Illustration/).setInputFiles({
      name: "projet.png",
      mimeType: "image/png",
      buffer: png,
    });
    await portfolio
      .getByRole("button", { name: "Ajouter", exact: true })
      .click();
    await expect(
      portfolio.getByRole("img", { name: "Illustration du projet" }),
    ).toBeVisible();

    const goals = page.getByRole("region", {
      name: "Objectifs professionnels",
    });
    await goals.getByText("Ajouter un objectif", { exact: true }).click();
    await goals
      .getByLabel("Intitulé de l’objectif")
      .fill("Objectif de recette");
    await goals.getByLabel("Statut").selectOption("ACTIVE");
    await goals.getByRole("button", { name: "Ajouter", exact: true }).click();
    await expect(
      goals.getByRole("heading", { name: "Objectif de recette" }),
    ).toBeVisible();

    const docs = page.getByRole("region", { name: "Documents professionnels" });
    await docs.getByText("Ajouter un document", { exact: true }).click();
    await docs.getByLabel(/Fichier PDF/).setInputFiles({
      name: "faux.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("fichier invalide"),
    });
    await docs.getByRole("button", { name: "Ajouter le document" }).click();
    await expect(docs.getByRole("alert")).toContainText("PDF valide");
    await docs.getByLabel(/Fichier PDF/).setInputFiles({
      name: "cv-fictif.pdf",
      mimeType: "application/pdf",
      buffer: pdf,
    });
    await docs.getByRole("button", { name: "Ajouter le document" }).click();
    const link = docs.getByRole("link", { name: "Télécharger cv-fictif.pdf" });
    await expect(link).toBeVisible();
    const response = await page.request.get(await link.getAttribute("href"));
    expect(response.status()).toBe(200);
    expect(await response.body()).toEqual(pdf);

    await captureServicesScreen(
      page,
      testInfo,
      "recette-s4-02",
      "profil-professionnel",
      { checkImages: true },
    );

    const other = await otherContext.newPage();
    await other.goto(profilePath);
    await loginServiceAccount(other, visitor);
    await expect(other).toHaveURL(profilePath);
    await expect(other.getByText(/Enregistre ton profil/)).toBeVisible();
    for (const text of [
      "Conception numérique",
      "Diplôme de recette modifié",
      "Projet fictif privé",
      "cv-fictif.pdf",
      "Objectif de recette",
    ]) {
      await expect(other.getByText(text, { exact: true })).toHaveCount(0);
    }

    const path =
      localSql(`select document.storage_path from public.professional_documents document
      join public.professional_profiles profile on profile.id = document.profile_id where profile.user_id = '${owner.id}'`);
    await docs.getByText("Supprimer cv-fictif.pdf", { exact: true }).click();
    await docs
      .getByRole("button", { name: "Confirmer la suppression" })
      .click();
    await expect(docs.getByText("Aucun document ajouté.")).toBeVisible();
    expect(
      localSql(
        `select count(*) from storage.objects where bucket_id = 'professional-documents' and name = '${path}'`,
      ),
    ).toBe("0");

    await portfolio
      .getByText("Modifier · Projet fictif privé", { exact: true })
      .click();
    await portfolio
      .locator("li")
      .getByLabel("Nom du projet")
      .fill("Projet fictif mis à jour");
    await portfolio.getByLabel("Retirer l’illustration actuelle").check();
    await portfolio
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(
      portfolio.getByRole("heading", { name: "Projet fictif mis à jour" }),
    ).toBeVisible();
    await expect(
      portfolio.getByRole("img", { name: "Illustration du projet" }),
    ).toHaveCount(0);
    expect(
      localSql(
        `select count(*) from storage.objects where bucket_id = 'career-portfolio' and split_part(name, '/', 1) = '${owner.id}'`,
      ),
    ).toBe("0");

    const removeEducation = educations.getByText("Supprimer cette fiche", {
      exact: true,
    });
    if (!(await removeEducation.isVisible())) {
      await educations
        .getByText("Modifier · Diplôme de recette modifié", { exact: true })
        .click();
    }
    await removeEducation.click();
    await educations
      .getByRole("button", { name: "Confirmer la suppression" })
      .click();
    await expect(
      educations.getByText("Aucune formation renseignée."),
    ).toBeVisible();

    await skills
      .getByRole("button", { name: "Retirer Gestion agile (démo)" })
      .click();
    await expect(skills.getByText("Aucune compétence ajoutée.")).toBeVisible();
  } finally {
    await otherContext.close();
    const filePaths = JSON.parse(
      localSql(`select jsonb_build_object(
      'professional-documents', coalesce((select jsonb_agg(name) from storage.objects where bucket_id = 'professional-documents' and split_part(name, '/', 1) = '${owner.id}'), '[]'),
      'career-portfolio', coalesce((select jsonb_agg(name) from storage.objects where bucket_id = 'career-portfolio' and split_part(name, '/', 1) = '${owner.id}'), '[]')
    )`),
    );
    localSql(`begin;
      create temp table career_cleanup on commit drop as select id from public.professional_profiles where user_id = '${owner.id}';
      delete from public.professional_documents where profile_id in (select id from career_cleanup);
      delete from public.career_goals where profile_id in (select id from career_cleanup);
      delete from public.portfolio_projects where profile_id in (select id from career_cleanup);
      delete from public.professional_experiences where profile_id in (select id from career_cleanup);
      delete from public.educations where profile_id in (select id from career_cleanup);
      delete from public.professional_profiles where id in (select id from career_cleanup);
      commit;`);
    const storage = createClient(
      localSupabaseUrl,
      localStorageServiceKey(),
      settings,
    );
    for (const [bucket, paths] of Object.entries(filePaths)) {
      if (paths.length)
        expect(
          (await storage.storage.from(bucket).remove(paths)).error,
        ).toBeNull();
    }
  }
});
