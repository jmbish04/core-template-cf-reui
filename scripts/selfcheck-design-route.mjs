#!/usr/bin/env node
/** Route-level checks for design-proxy refusals that pure helper checks cannot cover. */
import assert from "node:assert/strict";

import { designRouter } from "../src/backend/api/routes/design.ts";
import { createSessionCookie } from "../src/backend/lib/cookies.ts";

const env = {
  MAESTRO_PROJECT: "my-app",
  WORKER_API_KEY: "route-selfcheck-key",
  WORKER_NAME: "my-app",
};
const cookie = (await createSessionCookie(env)).split(";", 1)[0];
const url = "http://app/api/design/agentation/sessions";
const originalFetch = globalThis.fetch;
let fetchCalls = 0;

try {
  globalThis.fetch = async (_input, init) => {
    fetchCalls += 1;
    assert.equal(init?.redirect, "manual", "the bearer must never follow a redirect");
    return new Response(null, { status: 302, headers: { Location: "https://elsewhere.invalid" } });
  };

  const unsupported = await designRouter.request(
    url,
    {
      method: "POST",
      headers: {
        Cookie: cookie,
        "Content-Type": "text/plain",
        "Sec-Fetch-Site": "same-origin",
      },
      body: "not-json",
    },
    env,
  );
  assert.equal(unsupported.status, 415, "a non-JSON POST is rejected by the route");
  assert.deepEqual(await unsupported.json(), { error: "Send JSON" });
  assert.equal(fetchCalls, 0, "a rejected content type never reaches Maestro");

  const redirected = await designRouter.request(
    url,
    {
      method: "POST",
      headers: {
        Cookie: cookie,
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "same-origin",
      },
      body: "{}",
    },
    env,
  );
  assert.equal(redirected.status, 502, "a Maestro redirect is rejected by the route");
  assert.deepEqual(await redirected.json(), { error: "Colby Maestro redirected (302)" });
  assert.equal(fetchCalls, 1, "the redirect case reaches only the stubbed Maestro request");
} finally {
  globalThis.fetch = originalFetch;
}

console.log("selfcheck-design-route: 415 and redirect 502 cases passed");
