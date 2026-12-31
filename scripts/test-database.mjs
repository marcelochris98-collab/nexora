import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const containerResult = spawnSync(
  "docker",
  [
    "ps",
    "--filter",
    "label=com.supabase.cli.project=nexora",
    "--format",
    "{{.Names}}",
  ],
  { cwd: projectRoot, encoding: "utf8" },
);

if (containerResult.error) {
  throw containerResult.error;
}

if (containerResult.status !== 0) {
  process.stderr.write(containerResult.stderr);
  process.exit(containerResult.status ?? 1);
}

const databaseContainers = containerResult.stdout
  .split(/\r?\n/)
  .filter((name) => name.startsWith("supabase_db_"));

if (databaseContainers.length !== 1) {
  throw new Error(
    `Expected one running local Supabase database; found ${databaseContainers.length}. Start the stack with "pnpm exec supabase start".`,
  );
}

const seed = readFileSync(
  new URL("../supabase/seed.sql", import.meta.url),
  "utf8",
);
const tests = [
  "constraints.sql",
  "rls.sql",
  "registration.sql",
  "profile.sql",
  "jobs-moderation.sql",
  "jobs-catalog.sql",
  "jobs-bookmarks-directory.sql",
  "service-foundations.sql",
  "service-requests.sql",
  "service-catalog.sql",
  "service-provider.sql",
  "service-selection.sql",
  "career-profile.sql",
  "career-references.sql",
  "business-prospects.sql",
  "business-commissions.sql",
]
  .map((file) =>
    readFileSync(new URL(`../supabase/tests/${file}`, import.meta.url), "utf8"),
  )
  .join("\n");
const testResult = spawnSync(
  "docker",
  [
    "exec",
    "-i",
    databaseContainers[0],
    "psql",
    "-U",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
  ],
  { cwd: projectRoot, encoding: "utf8", input: `${seed}\n${seed}\n${tests}` },
);

if (testResult.error) {
  throw testResult.error;
}

process.stdout.write(testResult.stdout);
process.stderr.write(testResult.stderr);

if (testResult.status !== 0) {
  process.exit(testResult.status ?? 1);
}

process.stdout.write("Database tests passed; the seed was applied twice.\n");
