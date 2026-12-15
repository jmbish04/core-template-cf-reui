#!/usr/bin/env node
/** What may pass from this app to Colby Maestro. Break one rule in design-proxy.ts and a case fails. */
import assert from "node:assert/strict";

import { designUpstream, labelNote } from "../src/shared/design-proxy.ts";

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
console.log("selfcheck-design-proxy: all cases passed");
