/**
 * @fileoverview `/api/design/*` — forwards to Colby Maestro, which holds this app's design portal:
 * page goals, journeys, mockups, screenshots, change log and Agentation notes.
 *
 * The browser never sees the Maestro credential. `designUpstream` decides what may pass, and every
 * request needs a signed-in session. In `astro dev` the Vite server answers these paths instead
 * (scripts/design-dev.ts), because a local Worker cannot read the Secret Store.
 */
import { Hono } from "hono";
import { getCookie } from "hono/cookie";

import type { AppBindings } from "../index";

import {
  bodyTypeAllowed,
  designUpstream,
  isRedirect,
  labelNote,
  MAESTRO,
} from "../../../shared/design-proxy";
import { DEVICE_COOKIE, resolveDeviceSurface } from "../../../shared/device";
import { getWorkerApiKey } from "../../utils/secrets";
import { authMiddleware } from "../middleware/auth";

export const designRouter = new Hono<AppBindings>();

designRouter.use("*", authMiddleware);

designRouter.all("/*", async (c) => {
  const project = (c.env as { MAESTRO_PROJECT?: string }).MAESTRO_PROJECT || c.env.WORKER_NAME;
  const path = designUpstream(project, c.req.method, c.req.url, c.req.header("Sec-Fetch-Site"));
  if (!path) return c.json({ error: "Not allowed through the app" }, 403);
  if (!bodyTypeAllowed(c.req.method, c.req.header("Content-Type"))) {
    return c.json({ error: "Send JSON" }, 415);
  }

  const key = await getWorkerApiKey(c.env);
  if (!key) return c.json({ error: "Maestro is not reachable: the credential is not bound" }, 503);

  const { surface } = resolveDeviceSurface({
    userAgent: c.req.header("User-Agent"),
    cookie: getCookie(c, DEVICE_COOKIE),
  });

  try {
    const upstream = await fetch(MAESTRO + path, {
      method: c.req.method,
      headers: {
        Authorization: `Bearer ${key}`,
        Accept: c.req.header("Accept") ?? "application/json",
        ...(c.req.header("Content-Type") && { "Content-Type": c.req.header("Content-Type")! }),
      },
      body:
        c.req.method === "GET"
          ? undefined
          : labelNote(path, c.req.method, await c.req.text(), surface),
      signal: c.req.raw.signal,
      // Never follow a redirect with the bearer attached.
      redirect: "manual",
    });
    if (isRedirect(upstream.status)) {
      await upstream.body?.cancel();
      return c.json({ error: `Colby Maestro redirected (${upstream.status})` }, 502);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("design proxy:", error);
    return c.json({ error: "Colby Maestro did not answer" }, 502);
  }
});
