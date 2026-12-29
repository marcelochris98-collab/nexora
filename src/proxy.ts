import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { sessionCookieOptions } from "@/lib/supabase/session-cookies";
import { careerPassportPath } from "@/modules/career/domain/passport";
import { careerProfilePath } from "@/modules/career/domain/profile";
import {
  loginHref,
  loginReturnPath,
} from "@/modules/identity/schemas/login-return";

const returnablePaths = new Set([careerProfilePath, careerPassportPath]);

export async function proxy(request: NextRequest) {
  const redirectToLogin = () => {
    const canReturn = request.method === "GET" || request.method === "HEAD";
    const returnTo =
      canReturn && returnablePaths.has(request.nextUrl.pathname)
        ? loginReturnPath(request.nextUrl.pathname + request.nextUrl.search)
        : undefined;
    return NextResponse.redirect(
      new URL(returnTo ? loginHref(returnTo) : "/connexion", request.url),
      canReturn ? 307 : 303,
    );
  };
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    const response = redirectToLogin();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const { url, publishableKey } = getSupabasePublicEnv();
  let response = NextResponse.next({ request });
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookieOptions: sessionCookieOptions(url),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, authHeaders) {
        for (const { name, value } of cookiesToSet)
          request.cookies.set(name, value);
        const updatedResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll())
          updatedResponse.cookies.set(cookie);
        for (const { name, options, value } of cookiesToSet)
          updatedResponse.cookies.set(name, value, options);
        response = updatedResponse;
        for (const [name, value] of Object.entries(authHeaders))
          headers.set(name, value);
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) {
    const redirect = redirectToLogin();
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    response = redirect;
  }
  for (const [name, value] of headers) response.headers.set(name, value);
  return response;
}

export const config = {
  matcher: [
    "/espace/:path*",
    "/admin/:path*",
    "/profil/:path*",
    "/parametres/:path*",
  ],
};
