import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:31331";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "*.spec.mjs",
  workers: 1,
  timeout: 90_000,
  use: { baseURL, channel: "chrome" },
  webServer: {
    command: "pnpm start --hostname 127.0.0.1 --port 31331",
    url: baseURL,
    reuseExistingServer: false,
  },
});
