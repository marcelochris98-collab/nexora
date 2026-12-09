const allowedPath =
  /^\/(?:stages|favoris|(?:jobs|entreprises)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?)?$/;

export function loginReturnPath(input: unknown) {
  if (
    typeof input !== "string" ||
    input.length > 2048 ||
    !input.startsWith("/")
  ) {
    return undefined;
  }
  const origin = "https://nexora.invalid";
  try {
    const url = new URL(input, origin);
    if (url.origin === origin && allowedPath.test(url.pathname)) {
      return url.pathname + url.search;
    }
  } catch {
    return undefined;
  }
}

export function loginHref(returnTo: string) {
  return `/connexion?${new URLSearchParams({ retour: returnTo })}`;
}
