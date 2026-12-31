import { expect, test } from "@playwright/test";
import { captureServicesScreen } from "../helpers/services.mjs";

test("Accueil Career public aux six dimensions", async ({ page }, testInfo) => {
  await page.goto("/career");
  await expect(page.locator("main h1")).toBeVisible();
  await captureServicesScreen(page, testInfo, "recette-s4-06", "career", {
    checkImages: true,
  });
});
