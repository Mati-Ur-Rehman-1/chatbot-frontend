import { createFileRoute } from "@tanstack/react-router";

// Same-origin proxy to the KB Chatbot backend.
// The backend signs users in with a session cookie. Calling it through this
// route keeps that cookie first-party in every browser, in local dev, in the
// preview and on the published site, with no CORS setup.

const DEFAULT_UPSTREAM = "https://chatbot.mati-rehman.com";
const ALLOWED_PREFIXES = ["companies/", "kb/", "chat/", "conversation-history/"];
const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "cookie",
  "origin",
  "user-agent",
  "x-csrftoken",
];

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

/** Makes the backend's cookie belong to this site instead of the backend's domain. */
function rewriteCookie(cookie: string, secure: boolean): string {
  const parts = cookie
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^domain=/i.test(part));
  if (secure) return parts.join("; ");
  return parts
    .filter((part) => !/^secure$/i.test(part))
    .map((part) => (/^samesite=none$/i.test(part) ? "SameSite=Lax" : part))
    .join("; ");
}

async function proxy(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const rest = incoming.pathname.replace(/^\/api\/kb\/?/, "").replace(/\/+$/, "");
  // Every backend endpoint ends with a slash.
  const upstreamPath = `${rest}/`;
  if (upstreamPath.includes("..") || !ALLOWED_PREFIXES.some((p) => upstreamPath.startsWith(p))) {
    return jsonError(404, "not_found");
  }

  const base = (process.env["KB_API_BASE_URL"] ?? DEFAULT_UPSTREAM).replace(/\/+$/, "");
  const target = `${base}/${upstreamPath}${incoming.search}`;

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const init: RequestInit = { method: request.method, headers, redirect: "manual" };
  if (request.method !== "GET" && request.method !== "HEAD") {
    // Buffered so the backend receives a Content-Length (file uploads included).
    const body = await request.arrayBuffer();
    if (body.byteLength > 0) init.body = body;
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch {
    return jsonError(502, "upstream_unreachable");
  }

  const responseHeaders = new Headers({ "cache-control": "no-store" });
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("content-type", contentType);
  const secure = incoming.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append("set-cookie", rewriteCookie(cookie, secure));
  }

  const hasBody = upstream.status !== 204 && upstream.status !== 304;
  return new Response(hasBody ? upstream.body : null, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const Route = createFileRoute("/api/kb/$")({
  server: {
    handlers: {
      GET: ({ request }) => proxy(request),
      POST: ({ request }) => proxy(request),
      PATCH: ({ request }) => proxy(request),
      PUT: ({ request }) => proxy(request),
      DELETE: ({ request }) => proxy(request),
    },
  },
});
