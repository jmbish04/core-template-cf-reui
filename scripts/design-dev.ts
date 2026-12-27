import type { Plugin } from "vite";

/**
 * `astro dev` only: the `/design` portal and the Agentation toolbar reach Colby Maestro from here,
 * because a local Worker cannot read the Secret Store. The key comes from the `tokens` CLI on first
 * use, and never enters a file or the browser.
 */
import { execFileSync } from "node:child_process";
import { Readable } from "node:stream";

import {
  bodyTypeAllowed,
  designUpstream,
  isRedirect,
  labelNote,
  MAESTRO,
} from "../src/shared/design-proxy";
import { DEVICE_COOKIE, resolveDeviceSurface } from "../src/shared/device";

export function designDev(project: string): Plugin {
  let key: string | undefined;
  return {
    name: "design-dev",
    apply: "serve",
    // Before the Cloudflare plugin, which hands every request to the Worker.
    enforce: "pre",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        if (!/^\/(api\/design|design\.md)([/?]|$)/.test(url)) return next();
        const fail = (status: number, error: string) => {
          if (res.headersSent) return void res.end();
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error }));
        };
        // The key rides on every forwarded request: only this machine may use the proxy,
        // even when `astro dev --host` puts the dev server on the LAN.
        const from = req.socket.remoteAddress ?? "";
        // A local tunnel or reverse proxy also connects from loopback: refuse what it forwards,
        // and a Host that is not this machine (DNS rebinding).
        const forwarded = ["x-forwarded-for", "forwarded", "cf-connecting-ip"].some(
          (h) => req.headers[h],
        );
        const localHost = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host ?? "");
        if (!["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(from) || forwarded || !localHost) {
          return fail(403, "The design proxy answers this machine only");
        }
        const method = req.method ?? "GET";
        const path = designUpstream(project, method, url, req.headers["sec-fetch-site"] as string);
        if (!path) return fail(403, "Not allowed through the app");
        if (!bodyTypeAllowed(method, req.headers["content-type"])) return fail(415, "Send JSON");
        const { surface } = resolveDeviceSurface({
          userAgent: req.headers["user-agent"],
          cookie: req.headers.cookie?.match(new RegExp(`(?:^|; )${DEVICE_COOKIE}=([^;]*)`))?.[1],
        });
        const gone = new AbortController();
        res.on("close", () => gone.abort());
        try {
          key ??= execFileSync("tokens", ["show", "WORKER_API_KEY", "--value-only"], {
            encoding: "utf8",
          }).trim();
          if (!key) {
            key = undefined;
            return fail(500, "tokens returned no WORKER_API_KEY");
          }
          const upstream = await fetch(MAESTRO + path, {
            method,
            headers: {
              Authorization: `Bearer ${key}`,
              Accept: req.headers.accept ?? "application/json",
              ...(req.headers["content-type"] && { "Content-Type": req.headers["content-type"] }),
            },
            body:
              method === "GET"
                ? undefined
                : labelNote(
                    path,
                    method,
                    await new Response(Readable.toWeb(req) as ReadableStream).text(),
                    surface,
                  ),
            signal: gone.signal,
            // Never follow a redirect with the bearer attached.
            redirect: "manual",
          });
          if (isRedirect(upstream.status)) {
            await upstream.body?.cancel();
            return fail(502, `Colby Maestro redirected (${upstream.status})`);
          }
          res.statusCode = upstream.status;
          res.setHeader("Content-Type", upstream.headers.get("content-type") ?? "application/json");
          res.flushHeaders();
          if (!upstream.body) return res.end();
          Readable.fromWeb(upstream.body as never)
            .on("error", () => res.end())
            .pipe(res);
        } catch (error) {
          if (gone.signal.aborted) return;
          server.config.logger.error(`design: ${error instanceof Error ? error.message : error}`);
          fail(502, "Colby Maestro did not answer");
        }
      });
    },
  };
}
