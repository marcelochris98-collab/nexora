import assert from "node:assert/strict";
import { test } from "node:test";
import { proposalSchema } from "../src/modules/services/schemas/proposal.ts";

const fields = {
  message: " Un message de proposition. ",
  proposed_amount: "",
  estimated_duration_days: "",
};

test("la proposition distingue une valeur absente et une valeur nulle", () => {
  assert.deepEqual(proposalSchema.parse(fields), {
    message: "Un message de proposition.",
    proposed_amount: null,
    estimated_duration_days: null,
  });
  assert.deepEqual(
    proposalSchema.parse({
      ...fields,
      proposed_amount: "0",
      estimated_duration_days: "0",
    }),
    {
      message: "Un message de proposition.",
      proposed_amount: 0,
      estimated_duration_days: 0,
    },
  );
});

test("la proposition valide les entiers et leurs limites avec des messages de champ", () => {
  const invalid = proposalSchema.safeParse({
    message: "  \n ",
    proposed_amount: "1.5",
    estimated_duration_days: "2147483648",
  });
  assert.equal(invalid.success, false);
  assert.deepEqual(
    invalid.error.issues.map(({ path, message }) => [path[0], message]),
    [
      ["message", "Saisissez votre message de présentation."],
      [
        "proposed_amount",
        "Indiquez un montant entier en FCFA, positif ou nul, de 14 chiffres au maximum.",
      ],
      ["estimated_duration_days", "La durée est trop élevée."],
    ],
  );
  assert.equal(
    proposalSchema.safeParse({
      ...fields,
      proposed_amount: "99999999999999",
      estimated_duration_days: "2147483647",
    }).success,
    true,
  );
});
