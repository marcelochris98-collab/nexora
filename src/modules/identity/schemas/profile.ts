import { z } from "zod";

export const personalProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+0-9 ()-]*$/),
  locationId: z.union([z.guid(), z.literal("")]),
});

export const professionalProfileSchema = z.object({
  headline: z.string().trim().min(1).max(150),
  bio: z.string().trim().max(4000),
  availability: z.string().trim().min(1).max(30),
  portfolioUrl: z
    .string()
    .trim()
    .max(2048)
    .pipe(z.union([z.url({ protocol: /^https?$/ }), z.literal("")])),
  visibility: z.enum(["PRIVATE", "PUBLIC"]),
  skillIds: z.array(z.guid()),
});

export const maxAvatarBytes = 750 * 1024;

export function avatarExtension(type: string, bytes: Uint8Array) {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);

  if (type === "image/jpeg" && startsWith([0xff, 0xd8, 0xff])) return "jpg";
  if (
    type === "image/png" &&
    startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  )
    return "png";
  if (
    type === "image/webp" &&
    startsWith([0x52, 0x49, 0x46, 0x46]) &&
    startsWith([0x57, 0x45, 0x42, 0x50], 8)
  )
    return "webp";
  return null;
}
