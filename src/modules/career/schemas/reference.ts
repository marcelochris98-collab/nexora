import { z } from "zod";

export const referenceContentSchema = z
  .string()
  .trim()
  .min(1, "Rédige ton appréciation professionnelle.")
  .max(2000, "L’appréciation ne peut dépasser 2000 caractères.");
