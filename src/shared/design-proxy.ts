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
  const { pathname, search } = new URL(url, "http://app");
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
  if (method !== "POST" || !path.endsWith("/annotations")) return body;
  try {
    return JSON.stringify({ ...JSON.parse(body), client });
  } catch {
    return body; // Maestro answers 400 and says why.
  }
}
