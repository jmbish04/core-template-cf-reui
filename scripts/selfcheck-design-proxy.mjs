#!/usr/bin/env node
/** What may pass from this app to Colby Maestro. Break one rule in design-proxy.ts and a case fails. */
import assert from "node:assert/strict";

import {
  bodyTypeAllowed,
  designUpstream,
  isRedirect,
  labelNote,
} from "../src/shared/design-proxy.ts";

const go = (method, url, site) => designUpstream("my-app", method, url, site);

assert.equal(go("GET", "/api/design"), "/api/design/my-app");
assert.equal(go("GET", "/design.md"), "/api/design/my-app/design.md");
assert.equal(
  go("GET", "/api/design/notes?status=pending"),
  "/api/design/my-app/notes?status=pending",
);
assert.equal(
  go("POST", "/api/design/agentation/sessions", "same-origin"),
  "/api/design/my-app/agentation/sessions",
);

assert.equal(go("PUT", "/api/design/pages/home"), null, "the browser cannot change a page");
assert.equal(
  go("PATCH", "/api/design/notes/n1"),
  null,
  "the browser cannot resolve a note as an agent",
);
assert.equal(go("PUT", "/api/design/agentation/sessions"), null, "only the toolbar's own methods");
assert.equal(
  go("POST", "/api/design/agentation/sessions", "cross-site"),
  null,
  "another site cannot post a note",
);
assert.equal(
  go("GET", "/api/design/agentation%2F..%2F..%2Fissues"),
  null,
  "an encoded slash cannot leave the project",
);
assert.equal(go("GET", "/api/design/%2e%2e%2fissues"), null, "nor an encoded dot-dot");
assert.equal(go("GET", "/api/design/%E0%A4%A"), null, "a broken escape is refused, not thrown");

assert.equal(
  go("POST", "/api/design/agentation/sessions"),
  null,
  "a write with no Sec-Fetch-Site fails closed",
);
assert.equal(
  go("POST", "/api/design/agentation/sessions", "none"),
  null,
  "a write typed into the address bar is refused",
);
assert.equal(go("GET", "/api/design/../issues"), null, "a dot segment the parser rewrites");
assert.equal(go("GET", "/api/design/notes/../pages"), null, "a dot segment inside the prefix");
assert.equal(
  go("GET", "https://app.example/api/design/notes?status=pending"),
  "/api/design/my-app/notes?status=pending",
  "the Worker passes a full URL, and it still passes",
);
assert.equal(go("GET", "/api/designer"), null, "only the /api/design prefix itself");
assert.equal(designUpstream("", "GET", "/api/design", undefined), null, "an empty project");
assert.equal(designUpstream("..", "GET", "/api/design", undefined), null, "a dot-dot project");

const posted = go("POST", "/api/design/agentation/sessions/s1/annotations", "same-origin");
const note = JSON.parse(labelNote(posted, "POST", '{"id":"1","comment":"x"}', "tablet"));
assert.deepEqual(note, { id: "1", comment: "x", client: "tablet" }, "a note names its layout");
const opened = go("POST", "/api/design/agentation/sessions", "same-origin");
assert.equal(
  labelNote(opened, "POST", '{"url":"u"}', "tablet"),
  '{"url":"u"}',
  "a session does not",
);
assert.equal(
  labelNote(posted, "POST", "{", "tablet"),
  "{",
  "a broken body passes for Maestro to refuse",
);
assert.equal(
  JSON.parse(labelNote(posted + "?x=1", "POST", '{"id":"1"}', "mobile")).client,
  "mobile",
  "a query string does not hide the annotations path",
);
assert.equal(
  labelNote(posted, "POST", "[1]", "tablet"),
  "[1]",
  "an array passes for Maestro to refuse",
);
assert.equal(go("GET", "http://["), null, "an unparseable URL is refused, not thrown");
assert.ok(bodyTypeAllowed("DELETE", undefined), "the toolbar's DELETE has no body and no type");
assert.ok(!bodyTypeAllowed("DELETE", "text/plain"), "a DELETE claiming another type is refused");
assert.ok(!bodyTypeAllowed("POST", undefined), "a note with no type is refused");
assert.ok(!bodyTypeAllowed("POST", "text/plain"), "a cross-site-safe type is refused");
assert.ok(!bodyTypeAllowed("POST", "application/jsonx"), "the subtype must end at json");
assert.ok(
  bodyTypeAllowed("PATCH", "Application/JSON; charset=utf-8"),
  "the type is case-insensitive",
);
assert.ok(isRedirect(302) && isRedirect(308), "redirects are caught");
assert.ok(!isRedirect(304), "304 Not Modified is not a redirect");
console.log("selfcheck-design-proxy: all cases passed");
