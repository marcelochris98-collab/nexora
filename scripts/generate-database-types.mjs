import { writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import prettier from "prettier";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const packageManager = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const result = spawnSync(
  packageManager,
  ["exec", "supabase", "gen", "types", "typescript", "--schema", "public"],
  { cwd: projectRoot, encoding: "utf8" },
);

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  process.stderr.write(result.stderr);
  process.exit(result.status ?? 1);
}

const formattedTypes = await prettier.format(result.stdout, {
  parser: "typescript",
});
writeFileSync(
  new URL("../src/lib/supabase/database.types.ts", import.meta.url),
  formattedTypes,
);
process.stdout.write("Generated src/lib/supabase/database.types.ts.\n");
