import { avatarExtension } from "@/modules/identity/schemas/profile";

export const privateUploadMaxBytes = 750 * 1024;

export async function privateUploadExtension(file: File, allowImages: boolean) {
  if (!file.size || file.size > privateUploadMaxBytes) return null;
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (
    file.type === "application/pdf" &&
    new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-"
  ) {
    return "pdf";
  }
  return allowImages ? avatarExtension(file.type, bytes) : null;
}
