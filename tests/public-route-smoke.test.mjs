import test from "node:test";
import assert from "node:assert/strict";

const rawBaseUrl = process.env.COREVIA_PREVIEW_BASE_URL;
const allowedPreviewHost =
  "corevia-network-git-test-public-route-7f5c70-okerimaxwell8-2828.vercel.app";

function getPreviewBaseUrl() {
  assert.ok(
    rawBaseUrl,
    "Set COREVIA_PREVIEW_BASE_URL to the dedicated Corevia Preview deployment URL."
  );

  const url = new URL(rawBaseUrl);
  assert.equal(url.protocol, "https:", "Smoke tests require HTTPS.");
  assert.equal(
    url.hostname,
    allowedPreviewHost,
    "Safety stop: only the verified Corevia Preview deployment hostname is allowed."
  );
  assert.equal(
    url.username + url.password,
    "",
    "Safety stop: credentials must not be embedded in the Preview URL."
  );
  assert.equal(
    url.search,
    "",
    "Safety stop: query parameters are not allowed in the Preview base URL."
  );
  assert.equal(
    url.hash,
    "",
    "Safety stop: fragments are not allowed in the Preview base URL."
  );
  return url;
}

const baseUrl = rawBaseUrl ? getPreviewBaseUrl() : null;
const publicRoutes = [
  "/",
  "/login",
  "/register",
  "/academy",
  "/gigs",
  "/earn",
  "/opportunities",
  "/business-campaigns",
  "/contact",
  "/privacy",
  "/terms",
  "/trust"
];

test("Preview URL is explicitly configured for the verified Corevia Preview deployment", () => {
  assert.ok(
    baseUrl,
    "Set COREVIA_PREVIEW_BASE_URL to the verified Corevia Preview deployment URL."
  );
});

for (const route of publicRoutes) {
  test("GET " + route + " responds successfully on Preview without an auth redirect", { skip: !baseUrl }, async () => {
    const target = new URL(route, baseUrl);
    const response = await fetch(target, {
      method: "GET",
      redirect: "manual",
      headers: { "user-agent": "Corevia-Preview-Public-Smoke-Test/1.0" },
      signal: AbortSignal.timeout(20000)
    });

    assert.equal(
      response.status,
      200,
      route + " returned HTTP " + response.status + "; redirects are not followed so authentication or production redirects cannot look like a successful page check."
    );
    assert.match(
      response.headers.get("content-type") ?? "",
      /text\/html/i,
      route + " did not return an HTML page"
    );
  });
}
