import type { Portal } from "@/components/design/types";

/** Mobile: a feed. Pictures swipe sideways inside a page; landscape shows 2 pages per row. */
import {
  CLIENTS,
  counts,
  Libraries,
  Missing,
  NoPages,
  PortalLinks,
  Ready,
  ShotView,
} from "@/components/design/parts";
import { useDesign } from "@/components/design/use-design";
import { Frame, FramePanel } from "@/components/reui/frame";

const WIDTH = { desktop: "w-[85%]", tablet: "w-[70%]", mobile: "w-[25%]" };

export default function DesignHomeMobile() {
  const load = useDesign<Portal>("");
  return (
    <Ready load={load}>
      {(portal) => (
        <div className="flex flex-col gap-4">
          {portal.pages.length === 0 && <NoPages />}
          <div className="grid items-start gap-4 landscape:grid-cols-2">
            {portal.pages.map((page) => (
              <Frame key={page.slug} className="min-w-0">
                <FramePanel className="flex min-w-0 flex-col gap-3">
                  <a
                    href={`/design/${page.slug}`}
                    className="flex min-h-11 flex-col justify-center gap-0.5"
                  >
                    <span className="text-base font-semibold tracking-tight">
                      {page.title || page.route_path}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {counts(page)}
                    </span>
                  </a>
                  <div className="flex snap-x snap-mandatory items-start gap-3 overflow-x-auto overscroll-x-contain">
                    {CLIENTS.map(({ client }) => (
                      <ShotView
                        key={client}
                        client={client}
                        shots={page.screenshots}
                        title={page.title}
                        className={`${WIDTH[client]} shrink-0 snap-start`}
                      />
                    ))}
                  </div>
                  <p className="line-clamp-3 text-sm">
                    {page.goal_md || "The goal is not written yet."}
                  </p>
                  <Missing items={page.missing} />
                </FramePanel>
              </Frame>
            ))}
          </div>
          <Libraries portal={portal} />
          <PortalLinks portal={portal} size="lg" />
        </div>
      )}
    </Ready>
  );
}
