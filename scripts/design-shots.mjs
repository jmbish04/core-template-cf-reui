#!/usr/bin/env node
/**
 * Takes the 3 screenshots of a page that `/design` shows, and sends them to Colby Maestro.
 *
 *   pnpm design:shots <page slug> <url of the page> <issue id>
 *   pnpm design:shots chat http://localhost:4321/chat 100006458
 *
 * Each client gets the user agent that picks its own layout. It also saves the phone held
 * sideways, for you to look at. `chrome --screenshot` is not used: the review toolbar keeps a
 * stream open, and that command then never ends.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const [slug, url, issue] = process.argv.slice(2);
if (!slug || !URL.canParse(url ?? "") || !/^\d+$/.test(issue ?? "")) {
  console.error("Use: pnpm design:shots <page slug> <url of the page> <issue id>");
  process.exit(2);
}
const run = (command, ...args) => execFileSync(command, args, { encoding: "utf8" }).trim();
const project =
  process.env.MAESTRO_PROJECT ?? JSON.parse(readFileSync("package.json", "utf8")).name;

const SAFARI = "Version/18.0 Mobile/15E148 Safari/604.1";
const phone = {
  userAgent: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${SAFARI}`,
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const CLIENTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  tablet: {
    viewport: { width: 1200, height: 900 },
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (X11; GNU/Linux) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0.5993.70 Safari/537.36 Tesla/2023.44.30.5",
  },
  mobile: { ...phone, viewport: { width: 390, height: 844 } },
  "mobile-landscape": { ...phone, viewport: { width: 844, height: 390 } },
};

const dir = mkdtempSync(join(tmpdir(), "design-shots-"));
const form = new FormData();
form.set("issue_id", issue);
form.set("git_sha", run("git", "rev-parse", "HEAD"));
let wide = false;
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [client, options] of Object.entries(CLIENTS)) {
    const context = await browser.newContext({ ...options, colorScheme: "dark" });
    const page = await context.newPage();
    const answer = await page.goto(url, { waitUntil: "domcontentloaded" });
    if (!answer?.ok()) throw new Error(`${url} answered ${answer?.status()} on ${client}`);
    // Not "networkidle": the toolbar's stream keeps the network busy.
    await page.waitForTimeout(6000);
    // On a slow machine 6 seconds is not enough. A page that still loads stops the upload.
    await page.waitForFunction(
      () => !document.querySelector('[aria-busy="true"], [data-slot="skeleton"]'),
      undefined,
      { timeout: 60_000 },
    );
    await page.addStyleTag({
      content: "agentation-toolbar,[data-feedback-toolbar],astro-dev-toolbar{display:none!important}",
    });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const path = join(dir, `${client}.png`);
    const bytes = await page.screenshot({ path });
    console.log(`${path}${over > 0 ? `  WIDER THAN THE SCREEN by ${over} px` : ""}`);
    wide ||= over > 0;
    if (client !== "mobile-landscape")
      form.set(client, new File([bytes], `${client}.png`, { type: "image/png" }));
    await context.close();
  }
} finally {
  await browser.close();
}
if (wide) {
  console.error("Nothing was sent: fix the layout that is wider than its screen.");
  process.exit(1);
}

const response = await fetch(
  `https://maestro.hacolby.app/api/design/${project}/pages/${slug}/screenshots`,
  {
    method: "POST",
    headers: { Authorization: `Bearer ${run("tokens", "show", "WORKER_API_KEY", "--value-only")}` },
    body: form,
  },
);
const body = await response.text();
console.log(response.status, body);
if (!response.ok || JSON.parse(body).not_copied?.length) process.exit(1);
