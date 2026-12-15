import type { CaptureSet, Change, Note, PageDetail } from "@/components/design/types";
import type { DesignPageProps } from "@/components/design/views";

import { useDesign } from "@/components/design/use-design";

/** Loads only what the open view needs. */
export function usePage({ slug, view }: DesignPageProps) {
  const base = `/pages/${encodeURIComponent(slug)}`;
  return {
    page: useDesign<{ page: PageDetail }>(base),
    changes: useDesign<{ changes: Change[]; open_notes: Note[] }>(
      view === "changes" ? `${base}/changes` : null,
    ),
    sets: useDesign<{ sets: CaptureSet[] }>(view === "screenshots" ? `${base}/screenshots` : null),
  };
}
