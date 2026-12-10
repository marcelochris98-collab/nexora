export function sessionCookieOptions(supabaseUrl: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: new URL(supabaseUrl).protocol === "https:",
  };
}
