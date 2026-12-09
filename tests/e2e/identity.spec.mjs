import { createHmac, randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
  confirmationSubject,
  emailChangeSubject,
  latestMail,
  localSql,
  recoverySubject,
} from "../helpers/local-auth.mjs";

const firstPassword = "Mot-de-passe-fictif-42";
const recoveredPassword = "Nouveau-mot-de-passe-fictif-42";
const finalPassword = "Parametres-mot-de-passe-fictif-42";

const sprint2Viewports = [
  { width: 1920, height: 1080 },
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 640 },
];

async function captureSprint2Screen(page, testInfo, screen, viewport) {
  const size = `${viewport.width}x${viewport.height}`;
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    await document.fonts.ready;
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
    `${screen} à ${size}`,
  ).toBeLessThanOrEqual(viewport.width);
  const brokenImages = await page.evaluate(async () => {
    const images = Array.from(document.images).filter((image) => {
      const bounds = image.getBoundingClientRect();
      return bounds.width > 0 && bounds.height > 0 && bounds.top < innerHeight;
    });
    const statuses = await Promise.allSettled(
      images.map((image) => image.decode()),
    );
    return images
      .filter((_, index) => statuses[index].status === "rejected")
      .map((image) => image.alt || image.currentSrc);
  });
  expect(brokenImages, `${screen} à ${size}`).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("recette-sprint-2", `${screen}-${size}.png`),
    animations: "disabled",
  });
}

async function captureSprint2Viewports(page, testInfo, screen) {
  const original = page.viewportSize();
  try {
    for (const viewport of sprint2Viewports) {
      await test.step(`Capture ${screen} à ${viewport.width}×${viewport.height}`, async () => {
        await page.setViewportSize(viewport);
        await captureSprint2Screen(page, testInfo, screen, viewport);
        if (viewport.width === 1440 || viewport.width === 360) {
          const audit = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          expect(audit.violations.map(({ id }) => id)).toEqual([]);
        }
      });
    }
  } finally {
    await page.setViewportSize(original);
  }
}

async function getMail(address, subject, excludedId) {
  await expect
    .poll(async () => Boolean(await latestMail(address, subject, excludedId)), {
      message: `Mailpit doit recevoir le message « ${subject} »`,
      timeout: 15000,
    })
    .toBe(true);
  return latestMail(address, subject, excludedId);
}

async function signUp(page, email) {
  await page.goto("/inscription");
  await page.getByLabel("Prénom", { exact: true }).fill("Compte");
  await page.getByLabel("Nom", { exact: true }).fill("Fictif");
  await page.locator("#registration-email").fill(email);
  await page.locator("#new-password").fill(firstPassword);
  await page.locator("#confirm-password").fill(firstPassword);
  await page.getByRole("checkbox", { name: "Candidat", exact: true }).check();
  await page
    .getByRole("checkbox", { name: "Prestataire", exact: true })
    .check();
  await page
    .getByRole("checkbox", { name: "J’accepte les conditions du test local." })
    .check();
  await page.getByRole("button", { name: "S’inscrire", exact: true }).click();
  await expect(page).toHaveURL(/\/verification-email$/);
  return getMail(email, confirmationSubject);
}

function verificationCode(mail) {
  const code = mail.html.match(/<strong>\s*(\d{6})\s*<\/strong>/)?.[1];
  if (!code) throw new Error("Missing verification code");
  return code;
}

async function confirmEmail(page, email, code) {
  await page.locator("#verification-email").fill(email);
  await page.locator("#verification-code").fill(code);
  await page.getByRole("button", { name: "Vérifier mon adresse" }).click();
}

async function login(page, email, password) {
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
}

function recoveryPath(mail) {
  const token = mail.html.match(/#token_hash=([A-Za-z0-9_-]+)"/)?.[1];
  if (!token) throw new Error("Missing recovery token");
  return `/reinitialisation#token_hash=${token}`;
}

async function submitRecovery(page, path) {
  // Navigate away first to ensure each link opens a fresh form.
  await page.goto("/connexion");
  await page.goto(path);
  await page.locator("#reset-password").fill(recoveredPassword);
  await page.locator("#reset-confirm-password").fill(recoveredPassword);
  await page.getByRole("button", { name: "Changer mon mot de passe" }).click();
}

async function sendRecovery(page, email, excludedId) {
  await page.goto("/mot-de-passe-oublie");
  await page.locator("#recovery-email").fill(email);
  await page.getByRole("button", { name: "Envoyer le lien" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Si un compte correspond à cette adresse",
  );
  return getMail(email, recoverySubject, excludedId);
}

test("inscription, sessions, récupération, profil et paramètres", async ({
  page,
  context,
}) => {
  const email = `e2e-${randomUUID()}@example.test`;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/inscription");
  await page.getByRole("button", { name: "S’inscrire", exact: true }).click();
  await expect(page.getByText("Saisis ton prénom.")).toBeVisible();
  const signupAudit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(signupAudit.violations.map(({ id }) => id)).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);

  const first = await signUp(page, email);
  const initialCode = verificationCode(first);
  await confirmEmail(
    page,
    email,
    initialCode === "000000" ? "999999" : "000000",
  );
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "invalide ou a expiré",
  );
  localSql(
    `update auth.users set confirmation_sent_at = now() - interval '2 hours' where email = '${email}'`,
  );
  await page.reload();
  await confirmEmail(page, email, initialCode);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "invalide ou a expiré",
  );
  await page.getByRole("button", { name: "Renvoyer le code" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "un nouveau code a été envoyé",
  );
  await confirmEmail(
    page,
    email,
    verificationCode(await getMail(email, confirmationSubject, first.id)),
  );
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Ton adresse e-mail est vérifiée",
  );

  await page.goto("/espace");
  await expect(page.getByText("Compte connecté")).toBeVisible();
  await page.getByRole("button", { name: "Me déconnecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
  await page.goto("/espace");
  await expect(page).toHaveURL(/\/connexion$/);
  await page.goto("/connexion?next=https%3A%2F%2Fexample.test");
  await login(page, email, "mot-de-passe-incorrect");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "mot de passe incorrect",
  );
  await login(page, email, firstPassword);
  await expect(page).toHaveURL(/\/espace$/);
  await page.reload();
  await expect(page.getByText("Compte connecté")).toBeVisible();
  const cookies = (await context.cookies()).filter(({ name }) =>
    /^sb-.*-auth-token(?:\.\d+)?$/.test(name),
  );
  expect(cookies.length).toBeGreaterThan(0);
  expect(cookies.every(({ httpOnly }) => httpOnly)).toBe(true);
  const orderedCookies = [...cookies].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  const encoded = orderedCookies.map(({ value }) => value).join("");
  const { access_token, refresh_token, token_type, user } = JSON.parse(
    Buffer.from(encoded.slice(7), "base64url").toString(),
  );
  const cookieName = orderedCookies[0].name.replace(/\.\d+$/, "");
  const stale =
    "base64-" +
    Buffer.from(
      JSON.stringify({
        access_token,
        refresh_token,
        token_type,
        expires_at: 1,
        user: { id: user.id },
      }),
    ).toString("base64url");
  await context.clearCookies({ name: /^sb-.*-auth-token/ });
  const url = new URL(page.url()).origin;
  await context.addCookies([
    { name: cookieName, value: stale, url, httpOnly: true },
  ]);
  await page.reload();
  await expect(page.getByText("Compte connecté")).toBeVisible();
  const refreshed = (await context.cookies()).filter(({ name }) =>
    /^sb-.*-auth-token/.test(name),
  );
  expect(refreshed.length).toBeGreaterThan(0);
  expect(refreshed.every(({ value }) => value !== stale)).toBe(true);
  await context.clearCookies({ name: /^sb-.*-auth-token/ });
  await context.addCookies([
    { name: cookieName, value: "invalid", url, httpOnly: true },
  ]);
  await page.goto("/espace");
  await expect(page).toHaveURL(/\/connexion$/);

  const expiredMail = await sendRecovery(page, email);
  localSql(
    `update auth.users set recovery_sent_at = now() - interval '2 hours' where email = '${email}'`,
  );
  await submitRecovery(page, recoveryPath(expiredMail));
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Ce lien est invalide, expiré ou a déjà été utilisé",
  );
  await submitRecovery(page, `/reinitialisation#token_hash=${"0".repeat(64)}`);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Ce lien est invalide, expiré ou a déjà été utilisé",
  );
  const recovery = recoveryPath(
    await sendRecovery(page, email, expiredMail.id),
  );
  await submitRecovery(page, recovery);
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Ton mot de passe a été modifié",
  );
  await expect(page).toHaveURL(/\/reinitialisation$/);
  await expect(page).toHaveURL(/\/connexion$/);
  await submitRecovery(page, recovery);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Ce lien est invalide, expiré ou a déjà été utilisé",
  );
  await page.goto("/connexion");
  await login(page, email, recoveredPassword);
  await expect(page).toHaveURL(/\/espace$/);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/profil");
  await page.locator("#profile-first-name").fill("Profil de test");
  await page.locator("#profile-phone").fill("+237 600000000");
  await page.getByLabel("Localité").selectOption({ index: 1 });
  await page
    .getByRole("button", { name: "Enregistrer mes informations" })
    .click();
  await expect(
    page.getByText("Informations personnelles enregistrées."),
  ).toBeVisible();
  await page.locator("#professional-headline").fill("Développeur de test");
  await page.locator("#professional-availability").fill("Disponible");
  await page
    .getByRole("checkbox", { name: "Développement web (démo)" })
    .check();
  await expect(
    page.getByLabel("Visibilité du profil professionnel"),
  ).toHaveValue("PRIVATE");
  await page
    .getByLabel("Visibilité du profil professionnel")
    .selectOption("PUBLIC");
  await page.getByRole("button", { name: "Enregistrer mon profil" }).click();
  await expect(
    page.getByText("Profil professionnel enregistré."),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("#professional-headline")).toHaveValue(
    "Développeur de test",
  );
  await expect(
    page.getByRole("checkbox", { name: "Développement web (démo)" }),
  ).toBeChecked();
  await expect(
    page.getByLabel("Visibilité du profil professionnel"),
  ).toHaveValue("PUBLIC");
  await page.locator("#profile-avatar").setInputFiles({
    name: "test.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZJ1sAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await page.getByRole("button", { name: "Enregistrer ma photo" }).click();
  const avatar = page.getByRole("img", { name: "Ta photo de profil" });
  await expect(avatar).toBeVisible();
  const avatarUrl = new URL(await avatar.getAttribute("src"));
  expect((await fetch(avatarUrl)).ok).toBe(true);
  avatarUrl.pathname = avatarUrl.pathname.replace(
    "/object/sign/",
    "/object/public/",
  );
  avatarUrl.search = "";
  expect((await fetch(avatarUrl)).ok).toBe(false);

  await page.goto("/parametres");
  await page.locator("#account-current-password").fill(recoveredPassword);
  await page.locator("#account-new-password").fill(finalPassword);
  await page.locator("#account-confirm-password").fill(finalPassword);
  await page.getByRole("button", { name: "Modifier mon mot de passe" }).click();
  await expect(page.getByText("Mot de passe modifié.")).toBeVisible();
  const newEmail = `changed-${randomUUID()}@example.test`;
  await page.locator("#new-account-email").fill(newEmail);
  await page.getByRole("button", { name: "Demander la modification" }).click();
  await expect(
    page.getByText("Confirme la demande depuis ton ancienne adresse", {
      exact: false,
    }),
  ).toBeVisible();
  for (const address of [email, newEmail]) {
    const mail = await getMail(address, emailChangeSubject);
    const link = new URL(
      mail.html.match(/href="([^"]+)"/)?.[1].replaceAll("&amp;", "&"),
    );
    expect(link.origin).toBe("http://127.0.0.1:54321");
    const response = await fetch(link, { redirect: "manual" });
    expect([200, 302, 303]).toContain(response.status);
  }
  await page.reload();
  await expect(page.getByText(newEmail, { exact: true })).toBeVisible();
  await page
    .getByRole("checkbox", { name: "Je confirme ma demande de suppression." })
    .check();
  await page.getByRole("button", { name: "Envoyer ma demande" }).click();
  await expect(
    page.getByText("Ta demande de suppression est déjà enregistrée."),
  ).toBeVisible();
});

test("les écrans d’auth restent accessibles et responsives", async ({
  page,
}, testInfo) => {
  const routes = [
    "/connexion",
    "/inscription",
    "/verification-email",
    "/mot-de-passe-oublie",
    "/reinitialisation",
  ];
  const viewports = [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900 },
    { width: 1366, height: 768 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 1023, height: 768 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ];
  let photoRequests = 0;
  await page.route("**/images/home/home-hero.jpg", (route) => {
    photoRequests++;
    return route.continue();
  });

  for (const route of routes) {
    for (const viewport of viewports) {
      const size = `${viewport.width}x${viewport.height}`;
      await test.step(`${route} à ${size}`, async () => {
        await page.setViewportSize(viewport);
        const previousPhotoRequests = photoRequests;
        await page.goto(route);
        const main = page.getByRole("main");
        const panels = main.locator(":scope > div");
        const photoPanel = panels.first();
        const formPanel = panels.last();
        const title = main.getByRole("heading", { level: 1 });
        const form = main.locator("form");
        const submit = form.locator('button[type="submit"]');
        const backLink = main.getByRole("link", {
          name:
            route === "/connexion"
              ? "Retour à l’accueil"
              : "Retour à la connexion",
          exact: true,
        });
        await expect(backLink).toBeInViewport({ ratio: 1 });
        await expect(backLink).toHaveAttribute(
          "href",
          route === "/connexion" ? "/" : "/connexion",
        );
        await expect(main.getByRole("img", { name: "Nexora" })).toBeVisible();
        await expect(title).toBeVisible();
        await expect(submit).toBeVisible();
        const submitBounds = await submit.boundingBox();
        const formBounds = await form.boundingBox();
        expect(submitBounds.height).toBeGreaterThanOrEqual(50);
        expect(submitBounds.width).toBe(formBounds.width);
        if (route === "/connexion") {
          await expect(form.getByRole("separator")).toBeVisible();
        }
        if (route === "/inscription") {
          const firstName = await form
            .getByLabel("Prénom", { exact: true })
            .boundingBox();
          const lastName = await form
            .getByLabel("Nom", { exact: true })
            .boundingBox();
          const roles = form.getByRole("group", {
            name: "Choisissez un ou plusieurs rôles",
          });
          const cards = await Promise.all(
            (await roles.getByRole("checkbox").all()).map((role) =>
              role.boundingBox(),
            ),
          );
          expect(cards).toHaveLength(3);
          if (viewport.width >= 768) {
            expect(firstName.y).toBe(lastName.y);
            expect(new Set(cards.map((card) => card.y)).size).toBe(1);
          } else {
            expect(firstName.y + firstName.height).toBeLessThan(lastName.y);
            expect(new Set(cards.map((card) => card.x)).size).toBe(1);
            expect(new Set(cards.map((card) => card.y)).size).toBe(3);
          }
        }
        await expect(form.locator("img")).toHaveCount(0);
        await page.evaluate(() => document.fonts.ready);
        await expect(main).toHaveCSS("background-color", "rgb(255, 255, 255)");
        await expect(formPanel).toHaveCSS("background-image", "none");
        await expect(formPanel).toHaveCSS(
          "background-color",
          "rgb(255, 255, 255)",
        );
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);

        const formPanelBounds = await formPanel.boundingBox();
        expect(formPanelBounds.y).toBe(0);
        expect(formPanelBounds.height).toBeGreaterThanOrEqual(viewport.height);
        if (viewport.width >= 1024) {
          await expect(photoPanel).toHaveCSS(
            "background-image",
            /\/images\/home\/home-hero\.jpg/,
          );
          const photoBounds = await photoPanel.boundingBox();
          expect(photoBounds.x).toBe(0);
          expect(photoBounds.width).toBe(viewport.width / 2);
          expect(formPanelBounds.x).toBe(photoBounds.width);
          expect(formPanelBounds.width).toBe(photoBounds.width);
          expect(formPanelBounds.height).toBe(photoBounds.height);
          await expect
            .poll(() => photoRequests)
            .toBeGreaterThan(previousPhotoRequests);
        } else {
          await expect(photoPanel).toBeHidden();
          await expect(photoPanel).toHaveCSS("background-image", "none");
          expect(formPanelBounds.x).toBe(0);
          expect(formPanelBounds.width).toBe(viewport.width);
          expect(photoRequests).toBe(previousPhotoRequests);
        }
        await submit.scrollIntoViewIfNeeded();
        await expect(submit).toBeInViewport({ ratio: 1 });
        await page.evaluate(() => window.scrollTo(0, 0));

        if (viewport.width === 1440 || viewport.width === 360) {
          const audit = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
            .analyze();
          expect(audit.violations.map(({ id }) => id)).toEqual([]);
        }

        if (
          (route === "/connexion" || route === "/inscription") &&
          sprint2Viewports.some(({ width }) => width === viewport.width)
        ) {
          await captureSprint2Screen(page, testInfo, route.slice(1), viewport);
        }

        if (
          (route === "/connexion" || route === "/inscription") &&
          viewport.width !== 1023 &&
          viewport.width !== 1024
        ) {
          await page.screenshot({
            path: testInfo.outputPath(`${route.slice(1)}-${size}.png`),
            fullPage: true,
          });
        }
      });
    }
  }
});

test("les contrôles et les liens d’auth fonctionnent sur mobile au clavier", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/connexion");
  const password = page.getByLabel("Mot de passe", { exact: true });
  const showPassword = page.getByRole("button", {
    name: "Afficher le mot de passe",
  });
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Aller au contenu" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Retour à l’accueil" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByLabel("Adresse e-mail", { exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(password).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(showPassword).toBeFocused();
  await page.keyboard.press("Space");
  await expect(password).toHaveAttribute("type", "text");
  await page.keyboard.press("Enter");
  await expect(password).toHaveAttribute("type", "password");
  await page
    .getByRole("button", { name: "Se connecter", exact: true })
    .press("Enter");
  await expect(
    page.getByLabel("Adresse e-mail", { exact: true }),
  ).toHaveAccessibleDescription("Saisis une adresse e-mail valide.");
  await expect(password).toHaveAccessibleDescription(
    "Saisis ton mot de passe.",
  );

  await page.getByRole("link", { name: "Créer un compte" }).press("Enter");
  await expect(page).toHaveURL(/\/inscription$/);
  const candidate = page.getByRole("checkbox", {
    name: "Candidat",
    exact: true,
  });
  const provider = page.getByRole("checkbox", {
    name: "Prestataire",
    exact: true,
  });
  const client = page.getByRole("checkbox", { name: "Client", exact: true });
  await expect(candidate).toHaveAccessibleDescription(
    "Accédez aux offres et développez votre carrière.",
  );
  await expect(provider).toHaveAccessibleDescription(
    "Proposez vos services et trouvez des missions.",
  );
  await expect(client).toHaveAccessibleDescription(
    "Trouvez les talents et services qu’il vous faut.",
  );
  await candidate.press("Space");
  await page.keyboard.press("Tab");
  await expect(provider).toBeFocused();
  await page.keyboard.press("Space");
  for (const role of [candidate, provider]) {
    await expect(role).toBeChecked();
    await expect(role.locator("..").locator("svg").first()).toHaveCSS(
      "opacity",
      "1",
    );
  }
  await expect(client).not.toBeChecked();
  await page.screenshot({
    path: testInfo.outputPath("inscription-roles-selectionnes.png"),
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "J’ai déjà reçu un code" })
    .press("Enter");
  await expect(page).toHaveURL(/\/verification-email$/);
  await page
    .getByRole("link", { name: "Retour à l’inscription" })
    .press("Enter");
  await expect(page).toHaveURL(/\/inscription$/);
  await page
    .getByRole("link", { name: "Se connecter", exact: true })
    .press("Enter");
  await expect(page).toHaveURL(/\/connexion$/);
  await page
    .getByRole("link", { name: "Mot de passe oublié ?" })
    .press("Enter");
  await expect(page).toHaveURL(/\/mot-de-passe-oublie$/);
  await page
    .getByRole("link", { name: "Retour à la connexion" })
    .press("Enter");
  await expect(page).toHaveURL(/\/connexion$/);
  await page.getByRole("link", { name: "Vérifier mon adresse" }).press("Enter");
  await expect(page).toHaveURL(/\/verification-email$/);
  await page
    .getByRole("link", { name: "Retour à la connexion" })
    .press("Enter");
  await expect(page).toHaveURL(/\/connexion$/);
  await page.getByRole("link", { name: "Retour à l’accueil" }).press("Enter");
  await expect(page).toHaveURL("/");

  for (const route of ["/inscription", "/reinitialisation"]) {
    await page.goto(route);
    await page
      .getByRole("link", { name: "Retour à la connexion", exact: true })
      .press("Enter");
    await expect(page).toHaveURL(/\/connexion$/);
  }
});

function makeTotp(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.toUpperCase().replace(/=+$/, "")]
    .map((character) =>
      alphabet.indexOf(character).toString(2).padStart(5, "0"),
    )
    .join("");
  const key = Buffer.from(
    (bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)),
  );
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest.at(-1) & 15;
  return String(
    (digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000,
  ).padStart(6, "0");
}

async function addJobsReference(page, resource, fields) {
  await page.goto(`/admin/jobs/${resource}`);
  await page.getByRole("link", { name: /^Ajouter / }).click();
  const editor = page.locator("#fiche");
  for (const [label, value] of Object.entries(fields)) {
    const field = editor.getByLabel(label, { exact: true });
    if (typeof value === "boolean") {
      await field.setChecked(value);
    } else if (
      (await field.evaluate((element) => element.tagName)) === "SELECT"
    ) {
      await field.selectOption(value);
    } else {
      await field.fill(value);
    }
  }
  await editor.getByRole("button", { name: "Enregistrer" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Fiche enregistrée." }),
  ).toBeVisible();
}

async function exerciseJobModeration(page, testInfo, slug, companyId, email) {
  const base = "/admin/jobs/offres";
  const title = `Offre fictive ${slug}`;
  await page.goto(base);
  await page
    .getByRole("link", { name: "Créer une offre", exact: true })
    .click();
  const preview = page.locator("#apercu");
  for (const [label, value] of Object.entries({
    Intitulé: title,
    "Identifiant d’URL": slug,
    "Description et missions":
      "Offre fictive destinée à la recette du module Jobs.",
    Entreprise: companyId,
    Domaine: localSql(`select id from public.categories where slug='${slug}'`),
    "Type de contrat": "CDI",
    "Mode de travail": "REMOTE",
    Source: "10000000-0000-0000-0000-000000000041",
    "URL de la source": "https://example.test/offre",
    "Lien officiel de candidature": "https://example.test/candidatures",
    Expiration: `${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}T17:30`,
  })) {
    await preview.getByLabel(label, { exact: true }).fill(value);
  }
  await preview
    .getByLabel("Niveau d’expérience", { exact: true })
    .selectOption("UNKNOWN");
  await preview
    .getByRole("button", { name: "Enregistrer le brouillon" })
    .click();
  await expect(
    preview.getByRole("heading", { name: "Aperçu de l’offre" }),
  ).toBeVisible();
  await expect(
    preview.getByText("Brouillon", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    preview.getByText("Non renseignée", { exact: true }),
  ).toBeVisible();
  await preview.getByRole("link", { name: "Modifier", exact: true }).click();
  await preview
    .getByLabel("Rémunération minimale (FCFA)", { exact: true })
    .fill("150000");
  await preview
    .getByRole("button", { name: "Enregistrer les modifications" })
    .click();
  await expect(preview.getByText(/150.000 FCFA/)).toBeVisible();
  const moderate = async (label, reason) => {
    await preview.getByRole("button", { name: label, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: label });
    if (reason) await dialog.getByLabel("Motif obligatoire").fill(reason);
    await dialog
      .getByRole("button", { name: "Confirmer", exact: true })
      .click();
    await expect(dialog).not.toBeVisible();
  };
  await moderate("Soumettre à vérification");
  await expect(
    preview.getByRole("button", { name: "Publier l’offre" }),
  ).toHaveCount(0);
  await moderate("Rejeter l’offre", "Données fictives à compléter.");
  await expect(
    preview.getByText("Motif : Données fictives à compléter."),
  ).toBeVisible();
  await moderate("Soumettre à vérification");
  await moderate("Confirmer la vérification");
  await preview.getByRole("button", { name: "Publier l’offre" }).click();
  const publication = page.getByRole("dialog", { name: "Publier l’offre" });
  await expect(publication).toBeVisible();
  const publicationAudit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(publicationAudit.violations.map(({ id }) => id)).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("jobs-publication-1440x900.png"),
  });
  await publication
    .getByRole("button", { name: "Confirmer", exact: true })
    .click();
  await expect(publication).not.toBeVisible();
  await expect(
    preview.getByText("Publiée", { exact: true }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("jobs-offre-publiee-1440x900.png"),
    fullPage: true,
  });
  await moderate("Suspendre l’offre");
  await expect(
    preview.getByText("Suspendue", { exact: true }).first(),
  ).toBeVisible();

  const jobId = localSql(
    `select id from public.job_offers where slug='${slug}'`,
  );
  localSql(`insert into public.reports (reporter_id, job_id, reason, description, status)
    select id, '${jobId}', 'Signalement fictif', 'Donnée de recette.', 'PENDING'
    from auth.users where email='${email}'`);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/jobs/signalements");
  const report = page
    .getByRole("article")
    .filter({ has: page.getByRole("link", { name: title, exact: true }) });
  await expect(report).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(audit.violations.map(({ id }) => id)).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("jobs-signalements-390x844.png"),
    fullPage: true,
  });
  await report.getByRole("button", { name: "Marquer comme traité" }).click();
  await page
    .getByRole("dialog", { name: "Marquer comme traité" })
    .getByRole("button", { name: "Confirmer", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Signalement traité." }),
  ).toBeVisible();
  await page.getByLabel("État du signalement").selectOption("traites");
  await page.getByRole("button", { name: "Filtrer" }).click();
  await expect(report.getByText("Traité", { exact: true })).toBeVisible();
}

test("l’administration Jobs exige le TOTP et modère les emplois et référentiels", async ({
  page,
}, testInfo) => {
  const email = `mfa-${randomUUID()}@example.test`;
  const slug = `jobs-e2e-${randomUUID().slice(0, 8)}`;
  const companyName = `Entreprise fictive ${slug}`;
  await confirmEmail(page, email, verificationCode(await signUp(page, email)));
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "Ton adresse e-mail est vérifiée",
  );
  await page.goto("/admin/jobs/entreprises");
  await expect(page).toHaveURL(/\/espace$/);
  localSql(`insert into public.user_roles (user_id, role_id)
    select account.id, role.id from auth.users account cross join public.roles role
    where account.email='${email}' and role.code='ADMIN'`);

  try {
    await page.goto("/admin/jobs/entreprises");
    await expect(page).toHaveURL(/\/admin$/);
    await page
      .getByRole("button", { name: "Configurer la double authentification" })
      .click();
    const setup = page.locator("#mfa-setup-key");
    await expect(setup).toBeVisible();
    const secret = await setup.textContent();
    const code = page.getByLabel("Code de l’application");
    await code.fill(makeTotp(secret) === "000000" ? "999999" : "000000");
    await page.getByRole("button", { name: "Confirmer le code" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Ce code est invalide",
    );
    await code.fill(makeTotp(secret));
    await page.getByRole("button", { name: "Confirmer le code" }).click();
    await expect(page.getByRole("main").getByRole("status")).toHaveText(
      "Accès administratif confirmé.",
    );
    await page
      .getByRole("link", { name: "Administrer les référentiels Jobs" })
      .click();
    await expect(page).toHaveURL(/\/admin\/jobs\/entreprises$/);
    await page.setViewportSize({ width: 1440, height: 900 });
    await addJobsReference(page, "categories", {
      Nom: `Catégorie fictive ${slug}`,
      "Identifiant d’URL": slug,
      "Catégorie active": true,
    });
    await addJobsReference(page, "localites", {
      Nom: `Ville fictive ${slug}`,
      Type: "CITY",
      "Code pays": "CM",
    });
    await addJobsReference(page, "entreprises", {
      Nom: companyName,
      "Identifiant d’URL": slug,
      "Site officiel": "https://example.test",
      Catégorie: localSql(
        `select id from public.categories where slug='${slug}'`,
      ),
      Localité: localSql(
        `select id from public.locations where name='Ville fictive ${slug}'`,
      ),
      Vérification: "PENDING",
    });
    await page.getByLabel("Recherche", { exact: true }).fill(slug);
    await page.getByRole("button", { name: "Filtrer" }).click();
    const company = page.getByRole("row").filter({ hasText: companyName });
    await expect(company).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("jobs-entreprises-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "administration");
    await company.locator("summary").click();
    await company.getByRole("link", { name: "Modifier" }).click();
    await page
      .locator("#fiche")
      .getByLabel("Vérification", { exact: true })
      .selectOption("CONFIRMED");
    await page
      .locator("#fiche")
      .getByRole("button", { name: "Enregistrer" })
      .click();
    await expect(company).toContainText("Confirmée");

    const companyId = localSql(
      `select id from public.companies where slug='${slug}'`,
    );
    await addJobsReference(page, "sources", {
      Nom: `Source fictive ${slug}`,
      "URL de référence": "https://example.test/source",
      "Type de source": "MANUAL",
      "Statut de l’autorisation": "AUTHORIZED",
      "Source active": false,
    });
    await page.screenshot({
      path: testInfo.outputPath("jobs-sources-1440x900.png"),
      fullPage: true,
    });
    await addJobsReference(page, "canaux", {
      "Type de canal": "WEBSITE",
      "URL officielle": "https://example.test/candidatures",
      Entreprise: companyId,
      "Candidatures spontanées": "UNKNOWN",
      "URL de la preuve": "https://example.test/preuve",
      "Confirmer la vérification du canal": true,
    });
    await expect(
      page.getByRole("row").filter({ hasText: companyName }),
    ).toContainText("Vérifié");
    await addJobsReference(page, "membres", {
      Entreprise: companyId,
      Compte: localSql(`select id from auth.users where email='${email}'`),
      "Rôle dans l’entreprise": "MEMBER",
      Statut: "ACTIVE",
    });
    await expect(
      page.getByRole("row").filter({ hasText: companyName }),
    ).toContainText("ACTIVE");
    localSql(`insert into public.categories (name, slug, is_active)
      select 'Catégorie fictive ${slug} ' || series, '${slug}-page-' || series, true
      from generate_series(1, 13) as series`);
    await page.goto(`/admin/jobs/categories?q=${slug}`);
    await expect(page.getByText("1–12 sur 14")).toBeVisible();
    await page.getByRole("link", { name: "Page suivante" }).click();
    await expect(page.getByText("13–14 sur 14")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("aside summary").click();
    await page
      .getByRole("navigation", { name: "Référentiels Jobs" })
      .getByRole("link", { name: "Entreprises", exact: true })
      .click();
    await page.getByRole("link", { name: "Ajouter une entreprise" }).click();
    await expect(page.locator("#fiche").getByRole("heading")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath("jobs-formulaire-390x844.png"),
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await exerciseJobModeration(page, testInfo, slug, companyId, email);
    await page.goto("/espace");
    await page.getByRole("button", { name: "Me déconnecter" }).click();
    await expect(page).toHaveURL(/\/connexion$/);
    await login(page, email, firstPassword);
    await expect(page).toHaveURL(/\/espace$/);
    await page.goto("/admin");
    await expect(
      page.getByRole("button", { name: "Confirmer le code" }),
    ).toBeVisible();
    await expect(page.getByText("Accès administratif confirmé.")).toHaveCount(
      0,
    );
  } finally {
    localSql(`delete from public.reports where job_id in (select id from public.job_offers where slug='${slug}');
      delete from public.job_status_history where job_id in (select id from public.job_offers where slug='${slug}');
      delete from public.job_offers where slug='${slug}';
      delete from public.company_members where company_id in (select id from public.companies where slug='${slug}');
      delete from public.companies where slug='${slug}';
      delete from public.categories where slug='${slug}' or slug like '${slug}-page-%';
      delete from public.locations where name='Ville fictive ${slug}';
      delete from public.job_sources where name='Source fictive ${slug}';
      delete from public.user_roles membership using auth.users account, public.roles role
      where membership.user_id=account.id and membership.role_id=role.id
        and account.email='${email}' and role.code='ADMIN'`);
  }
});

test("l’accueil et le catalogue Jobs mènent aux offres publiques et à la candidature officielle", async ({
  page,
}, testInfo) => {
  const tag = randomUUID().slice(0, 8);
  const prefix = `catalogue-e2e-${tag}`;
  const owner = randomUUID();
  const company = randomUUID();
  const email = `catalogue-${randomUUID()}@example.test`;
  const title = `Offre fictive ${tag}`;
  const internship = `Stage fictif ${tag}`;
  const location = randomUUID();
  const region = randomUUID();
  const category = "10000000-0000-0000-0000-000000000011";
  const external = "https://example.test/emploi-officiel";

  localSql(`insert into auth.users (id) values ('${owner}');
    insert into public.profiles (id, first_name, last_name, status) values ('${owner}', 'Compte', 'Fictif', 'ACTIVE');
    insert into public.locations (id, parent_id, name, type, country_code) values
      ('${region}', null, 'Région fictive ${tag}', 'REGION', 'CM'),
      ('${location}', '${region}', 'Ville fictive A ${tag}', 'CITY', 'CM');
    insert into public.companies (id, name, slug, verification_status) values ('${company}', 'Entreprise fictive ${tag}', '${prefix}', 'CONFIRMED');
    insert into public.company_application_channels (company_id, channel_type, official_url, acceptance_status, source_url, verified_at)
    values ('${company}', 'WEBSITE', '${external}', 'UNKNOWN', 'https://example.test/preuve', now());
    insert into public.job_offers (title, slug, description, requirements, company_id, category_id, location_id, created_by,
      contract_type, experience_level, work_mode, salary_min, education_level, source_id, source_url, application_url, verified_at,
      status, published_at, expires_at)
    select fixture.title, '${prefix}-' || fixture.suffix, 'Description fictive pour la recette.', 'Exigences fictives.',
      '${company}', '${category}', '${location}', '${owner}', fixture.contract, 'JUNIOR', 'REMOTE', 150000, 'Bac+2',
      '10000000-0000-0000-0000-000000000041', 'https://example.test/preuve', '${external}', now(),
      fixture.status, now() + fixture.publication::interval, now() + fixture.expiration::interval
    from (values ('${title}','offre','CDI','PUBLISHED','-1 second','2 days'),
      ('${internship}','stage','STAGE','PUBLISHED','-2 seconds','3 days'),
      ('Expirée ${tag}','expiree','CDI','PUBLISHED','-2 days','-1 day'),
      ('Brouillon ${tag}','brouillon','CDI','DRAFT','-1 day','3 days')) fixture(title,suffix,contract,status,publication,expiration);
    insert into public.job_offers (title, slug, description, category_id, location_id, created_by,
      contract_type, experience_level, work_mode, status, published_at)
    select 'Pagination fictive ${tag} ' || series, '${prefix}-page-' || series,
      'Offre fictive de pagination.', '${category}', '${location}', '${owner}', 'CDI', 'JUNIOR',
      'REMOTE', 'PUBLISHED', now() - interval '1 day'
    from generate_series(1, 13) series;`);

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Ton talent mérite une opportunité." }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Navigation principale", exact: true })
        .getByRole("link", { name: "Accueil", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await page.screenshot({
      path: testInfo.outputPath("jobs-accueil-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "accueil");

    const search = page.getByRole("form", { name: "Rechercher des offres" });
    await search.getByLabel("Métier ou mot-clé").fill(tag);
    await search.getByLabel("Ville", { exact: true }).fill("Ville fictive A");
    await search.getByRole("button", { name: "Rechercher" }).click();
    await expect(page).toHaveURL(/\/jobs\?/);
    await expect(page.getByText("15 résultats", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Expirée|Brouillon/ }),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Suivante" }).click();
    await expect(page.getByText("Page 2 sur 2")).toBeVisible();
    await page.getByRole("link", { name: "Précédente" }).click();
    await expect(page.getByText("Page 1 sur 2")).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("jobs-catalogue-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "jobs");

    const sidebar = page.getByRole("complementary", {
      name: "Filtres des offres",
    });
    await sidebar.getByLabel("Ville", { exact: true }).selectOption(location);
    await sidebar.getByLabel("Région").selectOption(region);
    await sidebar.getByLabel("Domaine").selectOption("demo-it");
    await sidebar.getByLabel("Type de contrat").selectOption("CDI");
    await sidebar.getByLabel("Niveau d’expérience").selectOption("JUNIOR");
    await sidebar.getByLabel("Niveau d’études").selectOption("bac+2");
    await sidebar.getByLabel("Mode de travail").selectOption("REMOTE");
    await sidebar.getByLabel("Rémunération recherchée (FCFA)").fill("150000");
    await sidebar.getByLabel("Date de publication").selectOption("24H");
    await sidebar
      .getByRole("button", { name: "Appliquer les filtres" })
      .click();
    await expect(page.getByText("1 résultat", { exact: true })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("region")).toBe(region);
    await page.reload();
    await expect(sidebar.getByLabel("Niveau d’expérience")).toHaveValue(
      "JUNIOR",
    );
    await page.getByLabel("Trier par").selectOption("recent");
    await page.getByRole("button", { name: "Trier", exact: true }).click();
    await expect(page).toHaveURL(/tri=recent/);
    await expect(page.getByText("1 résultat", { exact: true })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("jobs-recherche-1440x900.png"),
      fullPage: true,
    });
    await page
      .getByRole("link", { name: "Retirer le filtre À distance", exact: true })
      .click();
    await expect(
      page.getByRole("link", {
        name: "Retirer le filtre À distance",
        exact: true,
      }),
    ).toHaveCount(0);
    await sidebar.getByLabel("Rémunération recherchée (FCFA)").fill("900000");
    await sidebar
      .getByRole("button", { name: "Appliquer les filtres" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Aucune offre trouvée" }),
    ).toBeVisible();
    await sidebar.getByRole("link", { name: "Réinitialiser" }).click();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(
      page.getByRole("list", { name: "Filtres actifs" }),
    ).toHaveCount(0);
    await page.goto(`/jobs?q=${tag}`);

    await page
      .getByRole("link", { name: `Voir l’offre : ${title}`, exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
    const application = page.getByRole("link", {
      name: "Postuler sur le site officiel",
    });
    await expect(application).toHaveAttribute(
      "href",
      `/jobs/${prefix}-offre/postuler`,
    );
    const redirect = await page.request.get(`/jobs/${prefix}-offre/postuler`, {
      maxRedirects: 0,
    });
    expect(redirect.status()).toBe(303);
    expect(redirect.headers().location).toBe(external);
    expect(redirect.headers()["cache-control"]).toBe("no-store");
    await page.screenshot({
      path: testInfo.outputPath("jobs-detail-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "offre");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/stages?q=${tag}`);
    await expect(
      page.getByRole("heading", { name: internship, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Filtres", exact: true })
      .press("Enter");
    const filters = page.getByRole("dialog", { name: "Filtrer les offres" });
    await expect(filters).toBeVisible();
    await filters.getByLabel("Domaine").selectOption("demo-it");
    await filters.getByLabel("Mode de travail").selectOption("REMOTE");
    await page.screenshot({
      path: testInfo.outputPath("jobs-filtres-390x844.png"),
    });

    await filters
      .getByRole("button", { name: "Appliquer les filtres" })
      .click();
    await expect(page).toHaveURL(/categorie=demo-it/);
    await expect(
      page.getByRole("heading", { name: internship, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const mobileAudit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(mobileAudit.violations.map(({ id }) => id)).toEqual([]);
    await page.screenshot({
      path: testInfo.outputPath("jobs-stages-390x844.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "stages");

    await page.goto(`/jobs/${prefix}-expiree`);
    await expect(
      page.getByRole("heading", { name: "Offre indisponible" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Postuler sur le site officiel" }),
    ).toHaveCount(0);

    await confirmEmail(
      page,
      email,
      verificationCode(await signUp(page, email)),
    );
    await expect(
      page.getByText("Ton adresse e-mail est vérifiée."),
    ).toBeVisible();
    await page.goto(`/jobs/${prefix}-offre`);
    await page.getByText("Signaler l’offre", { exact: true }).click();
    await page
      .getByLabel("Motif", { exact: true })
      .fill("Signalement fictif de recette");
    await page.getByRole("button", { name: "Envoyer le signalement" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Signalement transmis" }),
    ).toBeVisible();
    expect(
      localSql(`select count(*) from public.reports report
      join public.job_offers offer on offer.id=report.job_id where offer.slug='${prefix}-offre' and report.status='PENDING'`),
    ).toBe("1");

    localSql(`update public.job_offers set published_at=now()-interval '2 days', expires_at=now()-interval '1 day'
      where slug='${prefix}-offre'`);
    const expired = await page.request.get(`/jobs/${prefix}-offre/postuler`, {
      maxRedirects: 0,
    });
    expect(expired.headers().location).toMatch(
      /\/jobs\?candidature=indisponible$/,
    );
  } finally {
    localSql(`delete from public.reports where job_id in (select id from public.job_offers where created_by='${owner}');
      delete from public.job_offers where created_by='${owner}';
      delete from public.companies where id='${company}';
      delete from public.locations where id='${location}';
      delete from public.locations where id='${region}';
      delete from public.profiles where id='${owner}';
      delete from auth.users where id='${owner}';`);
  }
});

test("les favoris et l’annuaire des candidatures spontanées", async ({
  page,
}, testInfo) => {
  const tag = randomUUID().slice(0, 8);
  const slug = `annuaire-e2e-${tag}`;
  const company = randomUUID();
  const owner = randomUUID();
  const job = randomUUID();
  const email = `favoris-${randomUUID()}@example.test`;
  const title = `Offre annuaire ${tag}`;
  const name = `Entreprise annuaire ${tag}`;
  const official = "https://example.test/candidatures";

  localSql(`insert into auth.users (id) values ('${owner}');
    insert into public.profiles (id, first_name, last_name, status) values ('${owner}', 'Compte', 'Fictif', 'ACTIVE');
    insert into public.companies (id, name, slug, verification_status, description, website_url, category_id, location_id)
      values ('${company}', '${name}', '${slug}', 'CONFIRMED', 'Description publique fictive.',
        'https://example.test', '10000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000021');
    insert into public.company_application_channels (company_id, channel_type, official_url, contact_email, acceptance_status, source_url, verified_at)
      values ('${company}', 'WEBSITE', '${official}', 'interne@example.test', 'ACCEPTED', 'https://example.test/preuve', now()),
        ('${company}', 'WEBSITE', 'https://example.test/interne', null, 'NOT_ACCEPTED', 'https://example.test/preuve', null);
    insert into public.job_offers (id, title, slug, description, company_id, category_id, created_by,
      contract_type, experience_level, work_mode, status, published_at)
      values ('${job}', '${title}', '${slug}', 'Description de l’offre fictive.', '${company}',
        '10000000-0000-0000-0000-000000000011', '${owner}', 'CDI', 'JUNIOR', 'REMOTE', 'PUBLISHED', now() - interval '2 days');`);

  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/entreprises");
    const filters = page.getByRole("form", {
      name: "Rechercher des entreprises",
    });
    await filters.getByLabel("Nom de l’entreprise").fill(tag);
    await filters.getByLabel("Domaine").fill("Informatique");
    await filters.getByLabel("Ville").fill("Ville fictive A");
    await filters.getByRole("button", { name: "Rechercher" }).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Candidatures spontanées acceptées", { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("entreprises-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "annuaire");
    await page.getByRole("link", { name: `Voir la fiche de ${name}` }).click();
    await expect(page).toHaveURL(new RegExp(`/entreprises/${slug}$`));
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Accéder au canal officiel" }),
    ).toHaveAttribute("href", official);
    await expect(page.getByText("interne@example.test")).toHaveCount(0);
    await expect(
      page.locator('a[href="https://example.test/interne"]'),
    ).toHaveCount(0);
    await expect(page.getByText(/Vérification le/)).toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path: testInfo.outputPath("entreprise-390x844.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "entreprise");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(audit.violations.map(({ id }) => id)).toEqual([]);

    await confirmEmail(
      page,
      email,
      verificationCode(await signUp(page, email)),
    );
    await expect(
      page.getByText("Ton adresse e-mail est vérifiée."),
    ).toBeVisible();
    await page.context().clearCookies();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/jobs/${slug}`);
    await page
      .getByRole("link", { name: "Se connecter pour ajouter aux favoris" })
      .click();
    await expect(page).toHaveURL(/\/connexion\?retour=/);
    expect(new URL(page.url()).searchParams.get("retour")).toBe(
      `/jobs/${slug}`,
    );
    await login(page, email, firstPassword);
    await expect(page).toHaveURL(new RegExp(`/jobs/${slug}$`));

    await page
      .getByRole("button", { name: "Ajouter aux favoris", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Retirer des favoris", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Favoris", exact: true }).click();
    await expect(page).toHaveURL(/\/favoris$/);
    await expect(
      page.getByRole("heading", { name: "Mes favoris" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath("favoris-1440x900.png"),
      fullPage: true,
    });
    await captureSprint2Viewports(page, testInfo, "favoris");
    localSql(
      `update public.job_offers set expires_at = now() - interval '1 day' where id = '${job}'`,
    );
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Offre indisponible" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
    await page
      .getByRole("button", { name: "Retirer des favoris", exact: true })
      .click();
    await expect(
      page.getByRole("link", { name: "Explorer les offres" }),
    ).toBeVisible();

    await page.context().clearCookies();
    await page.goto("/favoris");
    await expect(page).toHaveURL(/\/connexion\?retour=%2Ffavoris$/);
  } finally {
    localSql(`delete from public.job_offers where id = '${job}';
      delete from public.companies where id = '${company}';
      delete from public.profiles where id = '${owner}';
      delete from auth.users where id = '${owner}';`);
  }
});

test("le domaine de staging demande aux robots de ne pas indexer les pages", async ({
  request,
}) => {
  for (const route of ["/", "/entreprises"]) {
    const publicResponse = await request.get(route);
    expect(publicResponse.status()).toBe(200);
    expect(publicResponse.headers()["x-robots-tag"]).toBeUndefined();

    const stagingResponse = await request.get(route, {
      headers: { Host: "nexora-staging.nexora-staging.workers.dev" },
    });
    expect(stagingResponse.status()).toBe(200);
    expect(stagingResponse.headers()["x-robots-tag"]).toBe("noindex, nofollow");
  }
});
