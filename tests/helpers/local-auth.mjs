import { createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";

export const localSupabaseUrl = "http://127.0.0.1:54321";
const mailpitUrl = "http://127.0.0.1:54324";

function localSupabaseStatus() {
  const output = execFileSync(
    "pnpm",
    ["exec", "supabase", "status", "--output", "json"],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  return JSON.parse(output);
}

export function localPublishableKey() {
  const { PUBLISHABLE_KEY } = localSupabaseStatus();
  if (typeof PUBLISHABLE_KEY !== "string" || !PUBLISHABLE_KEY) {
    throw new Error(
      "Start the local Supabase stack before running auth tests.",
    );
  }
  return PUBLISHABLE_KEY;
}

export function localStorageServiceKey() {
  const { SERVICE_ROLE_KEY } = localSupabaseStatus();
  if (typeof SERVICE_ROLE_KEY !== "string" || !SERVICE_ROLE_KEY) {
    throw new Error("The local Supabase service role key is unavailable.");
  }
  return SERVICE_ROLE_KEY;
}

export function localSql(sql) {
  return execFileSync(
    "docker",
    [
      "exec",
      "supabase_db_nexora",
      "psql",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-At",
      "-c",
      sql,
    ],
    {
      encoding: "utf8",
    },
  ).trim();
}

export async function latestMail(address, subject, excludedId) {
  const searchUrl = new URL("/api/v1/search", mailpitUrl);
  searchUrl.searchParams.set("query", `to:${address}`);
  const search = await fetch(searchUrl);
  if (!search.ok) throw new Error("Mailpit search failed");
  const { messages } = await search.json();
  const match = messages.find(
    (message) => message.Subject === subject && message.ID !== excludedId,
  );
  if (!match) return null;

  const detail = await fetch(
    new URL(`/api/v1/message/${match.ID}`, mailpitUrl),
  );
  if (!detail.ok) throw new Error("Mailpit message could not be read");
  const body = await detail.json();
  return { id: match.ID, html: body.HTML };
}

export const confirmationSubject = "Nexora — code de vérification";
export const recoverySubject = "Nexora — réinitialisation du mot de passe";
export const emailChangeSubject =
  "Nexora — confirmation du changement d’adresse";

export function makeTotp(secret) {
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
