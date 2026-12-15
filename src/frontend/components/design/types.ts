/** The shapes Colby Maestro answers with under `/api/design/{project}`. Timestamps are ISO strings. */
import type { DeviceSurface } from "@/lib/device";

export type Client = DeviceSurface;

export interface Shot {
  client: Client;
  image_url: string;
  captured_at: string;
}

export interface PageSummary {
  slug: string;
  title: string;
  route_path: string;
  goal_md: string;
  /** Latest screenshot per client. A client with no screenshot is absent here and named in `missing`. */
  screenshots: Shot[];
  change_count: number;
  open_note_count: number;
  /** What the page lacks, by name: `goal`, `journey`, `layout:tablet`, `screenshot:mobile`, `mockup`. */
  missing: string[];
  updated_at: string;
}

export interface Library {
  name: string;
  role: string;
  url: string;
}

export interface Portal {
  project: { key: string; name: string; url: string };
  libraries: Library[];
  pages: PageSummary[];
}

export interface Mockup {
  client: Client | "";
  image_url: string;
  stitch_url: string;
  created_at: string;
}

export interface PageDetail extends PageSummary {
  journey: { does: string; sees: string }[];
  journey_issue: { issue_id: number; title: string; url: string } | null;
  hookups: { method: string; path: string; purpose: string }[];
  blocks: { registry: string; item: string; url: string; used_for: string }[];
  /** Source file per client. */
  layouts: Partial<Record<Client, string>>;
  mockups: Mockup[];
}

export interface Note {
  note_id: string;
  comment: string;
  element: string;
  client: Client | "";
  status: "pending" | "acknowledged" | "resolved" | "dismissed";
  resolution: string;
  created_at: string;
}

export interface Change {
  change_id: string;
  kind: "built" | "revised" | "mockup" | "retrofit";
  summary: string;
  pr: { number: number; url: string; state: string } | null;
  issue: { issue_id: number; title: string; url: string } | null;
  notes: Note[];
  created_at: string;
}

export interface CaptureSet {
  set_id: string;
  git_sha: string;
  created_at: string;
  shots: Shot[];
}
