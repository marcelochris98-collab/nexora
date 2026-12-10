import { connection } from "next/server";
import { getPublicJobApplication } from "@/modules/jobs/application/public-catalog";

export async function GET(
  request: Request,
  { params }: RouteContext<"/jobs/[slug]/postuler">,
) {
  await connection();
  const { slug } = await params;
  let destination: string | null;
  try {
    destination = await getPublicJobApplication(slug);
  } catch {
    destination = null;
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location:
        destination ??
        new URL("/jobs?candidature=indisponible", request.url).href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
