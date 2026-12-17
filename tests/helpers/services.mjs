import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";
import { confirmationSubject, latestMail } from "./local-auth.mjs";

const password = "Mot-de-passe-fictif-42";

export async function createServiceAccount(supabase, role, firstName) {
  const email = `services-${randomUUID()}@example.test`;
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        registration: {
          first_name: firstName,
          last_name: "Fictif",
          roles: Array.isArray(role) ? role : [role],
          terms_accepted: true,
          terms_version: "local-test-v1",
        },
      },
    },
  });
  expect(error).toBeNull();
  let mail;
  await expect
    .poll(async () => {
      mail = await latestMail(email, confirmationSubject);
      return Boolean(mail);
    })
    .toBe(true);
  const token = mail.html.match(/<strong>\s*(\d{6})\s*<\/strong>/)?.[1];
  expect(token).toBeTruthy();
  const verified = await supabase.auth.verifyOtp({
    email,
    token,
    type: "email",
  });
  expect(verified.error).toBeNull();
  return { email, id: verified.data.user.id };
}

export async function loginServiceAccount(page, { email }) {
  await page.locator("#login-email").fill(email);
  await page.locator("#login-password").fill(password);
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
}

export async function captureServicesScreen(
  page,
  testInfo,
  folder,
  screen,
  { fullPage = true, checkImages = false } = {},
) {
  const initial = page.viewportSize();
  for (const [width, height] of [
    [1920, 1080],
    [1440, 900],
    [1366, 768],
    [768, 1024],
    [390, 844],
    [360, 640],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      screen,
    ).toBeLessThanOrEqual(width);
    if (checkImages) {
      const broken = await page.evaluate(async () => {
        const visible = [...document.images].filter((image) => {
          const bounds = image.getBoundingClientRect();
          return (
            bounds.width > 0 && bounds.height > 0 && bounds.top < innerHeight
          );
        });
        const results = await Promise.allSettled(
          visible.map((image) => image.decode()),
        );
        return visible
          .filter((_, index) => results[index].status === "rejected")
          .map((image) => image.alt || image.currentSrc);
      });
      expect(broken, `${screen} à ${width}px`).toEqual([]);
    }
    if (width === 1440 || width === 360) {
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(
        audit.violations.map(({ id, nodes }) => ({
          id,
          nodes: nodes.map(({ target, failureSummary }) => ({
            target,
            failureSummary,
          })),
        })),
        `${screen} à ${width}px`,
      ).toEqual([]);
    }
    await page.screenshot({
      path: testInfo.outputPath(folder, `${screen}-${width}x${height}.png`),
      animations: "disabled",
      fullPage,
    });
  }
  await page.setViewportSize(initial);
}
