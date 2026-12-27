/**
 * What this app may forward to Colby Maestro, which holds the content of its `/design` portal.
 * The Worker uses it when deployed, the Vite dev server in `astro dev`.
 */
export const MAESTRO = "https://maestro.hacolby.app";

/**
 * The Maestro path for one portal request, or `null` when it may not pass. Reads pass. Writes pass
 * only for the Agentation toolbar, and never from another site: a note is text an agent acts on.
 */
export function designUpstream(
  project: string,
  method: string,
  url: string,
  fetchSite: string | undefined,
): string | null {
  // One plain name, never empty, "." or "..": it becomes a path segment on Maestro.
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(project)) return null;
  const { pathname, search } = new URL(url, "http://app");
  // A path the URL parser had to rewrite (dot segments) is refused, not followed. The Worker
  // passes a full URL and the dev server a bare path, so compare the path part only.
  if (pathname !== url.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "").split(/[?#]/)[0]) {
    return null;
  }
  if (pathname !== "/design.md" && !/^\/api\/design(\/|$)/.test(pathname)) return null;
  const rest = pathname === "/design.md" ? "/design.md" : pathname.replace(/^\/api\/design/, "");
  let parts: string[];
  try {
    parts = rest.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  if (parts.some((part) => part === "." || part === ".." || part.includes("/"))) return null;
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") return null;
  const write = ["POST", "PATCH", "DELETE"].includes(method) && parts[0] === "agentation";
  if (method !== "GET" && !write) return null;
  // A write must say it came from this page. A missing header fails closed.
  if (write && fetchSite !== "same-origin") return null;
  return (
    ["/api/design", encodeURIComponent(project), ...parts.map(encodeURIComponent)].join("/") +
    search
  );
}

/**
 * Names the layout a new note is on. The toolbar sends the page's URL, which is the same for all 3
 * layouts, so without this the agent cannot tell which of the 3 files the note is about.
 */
export function labelNote(path: string, method: string, body: string, client: string): string {
  if (method !== "POST" || !path.split("?")[0].endsWith("/annotations")) return body;
  try {
    const note: unknown = JSON.parse(body);
    if (!note || typeof note !== "object" || Array.isArray(note)) return body;
    return JSON.stringify({ ...note, client });
  } catch {
    return body; // Maestro answers 400 and says why.
  }
}
