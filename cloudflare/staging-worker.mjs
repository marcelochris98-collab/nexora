import { createHash, timingSafeEqual } from "node:crypto";
import openNext from "../.open-next/worker.js";

export * from "../.open-next/worker.js";

const stagingHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function digest(value) {
  return createHash("sha256").update(value).digest();
}

const stagingWorker = {
  async fetch(request, env, ctx) {
    if (!env.STAGING_PASSWORD) {
      return new Response("Staging indisponible.", {
        status: 503,
        headers: stagingHeaders,
      });
    }

    const credentials = request.headers
      .get("Authorization")
      ?.match(/^Basic ([A-Za-z0-9+/]+={0,2})$/i)?.[1];
    const expected = Buffer.from(`staging:${env.STAGING_PASSWORD}`).toString(
      "base64",
    );
    if (
      !credentials ||
      !timingSafeEqual(digest(credentials), digest(expected))
    ) {
      return new Response("Connexion requise.", {
        status: 401,
        headers: {
          ...stagingHeaders,
          "WWW-Authenticate": 'Basic realm="Nexora staging", charset="UTF-8"',
        },
      });
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete("Authorization");
    const response = await openNext.fetch(
      new Request(request, { headers: requestHeaders }),
      env,
      ctx,
    );
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(stagingHeaders)) {
      headers.set(name, value);
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};

export default stagingWorker;
