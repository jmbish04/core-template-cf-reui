import type { Plugin } from "vite";

/**
 * `astro dev` only: the `/design` portal and the Agentation toolbar reach Colby Maestro from here,
 * because a local Worker cannot read the Secret Store. The key comes from the `tokens` CLI on first
 * use, and never enters a file or the browser.
 */
import { execFileSync } from "node:child_process";
import { Readable } from "node:stream";

import { designUpstream, labelNote, MAESTRO } from "../src/shared/design-proxy";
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
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error }));
        };
        const method = req.method ?? "GET";
        const path = designUpstream(project, method, url, req.headers["sec-fetch-site"] as string);
        if (!path) return fail(403, "Not allowed through the app");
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
          });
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
