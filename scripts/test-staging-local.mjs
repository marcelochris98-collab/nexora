import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { unstable_dev } from "wrangler";

const password = randomUUID();
const worker = await unstable_dev("cloudflare/staging-worker.mjs", {
  config: "wrangler.jsonc",
  env: "staging",
  local: true,
  ip: "127.0.0.1",
  port: 0,
  persist: false,
  vars: { STAGING_PASSWORD: password },
  experimental: { disableExperimentalWarning: true, watch: false },
});
try {
  const authorization =
    "Basic " + Buffer.from("staging:" + password).toString("base64");
  async function check(path, status, authenticated = true) {
    const response = await worker.fetch(path, {
      headers: authenticated ? { authorization } : {},
      redirect: "manual",
    });
    console.log(path, response.status);
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    await response.arrayBuffer();
  }
  await check("/career", 401, false);
  await check("/images/home/home-hero.jpg", 401, false);
  await check("/career", 200);
  await check("/admin/commissions", 307);
  await check("/admin/prospects", 307);
  await check("/espace/carriere/passeport", 307);
  await check("/images/home/home-hero.jpg", 200);
  for (const name of ["jobs", "services", "companies", "career"]) {
    await check("/images/" + name + "/" + name + "-hero.webp", 404);
  }
} finally {
  await worker.stop();
}
