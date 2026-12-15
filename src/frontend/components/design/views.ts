/** The 3 views of one page. The URL picks the view, so each one has a link. */
export const VIEWS = [
  { view: "overview", label: "Overview", path: "" },
  { view: "screenshots", label: "Screenshots", path: "/screenshots" },
  { view: "changes", label: "Changes", path: "/changes" },
] as const;

export type View = (typeof VIEWS)[number]["view"];
export interface DesignPageProps {
  slug: string;
  view: View;
}
