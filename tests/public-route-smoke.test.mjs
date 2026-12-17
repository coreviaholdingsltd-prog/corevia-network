import test from "node:test";
import assert from "node:assert/strict";

const rawBaseUrl = process.env.COREVIA_PREVIEW_BASE_URL;

function getPreviewBaseUrl() {
  assert.ok(
    rawBaseUrl,
    "Set COREVIA_PREVIEW_BASE_URL to a dedicated Vercel Preview deployment URL."
  );

  const url = new URL(rawBaseUrl);
  assert.equal(url.protocol, "https:", "Smoke tests require HTTPS.");
  assert.ok(
    url.hostname.endsWith(".vercel.app"),
    "Safety stop: this suite only accepts a Vercel Preview hostname, never the production domain."
  );
  assert.ok(
    !["network.coreviaholdingltd.com", "corevia-network-phi.vercel.app", "corevia-network-okerimaxwell8-2828.vercel.app"].includes(url.hostname),
    "Safety stop: the configured host is a known production alias."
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

test("Preview URL is explicitly configured and is not a production host", () => {
  assert.ok(baseUrl, "Set COREVIA_PREVIEW_BASE_URL to a dedicated Vercel Preview deployment URL.");
});

for (const route of publicRoutes) {
  test(`GET ${route} responds successfully on Preview`, { skip: !baseUrl }, async () => {
    const target = new URL(route, baseUrl);
    const response = await fetch(target, {
      method: "GET",
      redirect: "follow",
      headers: { "user-agent": "Corevia-Preview-Public-Smoke-Test/1.0" },
      signal: AbortSignal.timeout(20000)
    });

    assert.equal(response.status, 200, `${route} returned HTTP ${response.status}`);
    assert.match(
      response.headers.get("content-type") ?? "",
      /text\/html/i,
      `${route} did not return an HTML page`
    );
  });
}
