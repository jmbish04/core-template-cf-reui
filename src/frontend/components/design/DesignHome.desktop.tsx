import type { Portal } from "@/components/design/types";

/** Desktop: one row per page. The story is on the left, the 3 clients sit side by side. */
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

// The shares are the shapes of the 3 devices, so all 3 stand equally tall.
const WIDTH = { desktop: "flex-[16.4]", tablet: "flex-[13.1]", mobile: "flex-[4.95]" };

export default function DesignHomeDesktop() {
  const load = useDesign<Portal>("");
  return (
    <Ready load={load}>
      {(portal) => (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Libraries portal={portal} />
            <PortalLinks portal={portal} />
          </div>
          {portal.pages.length === 0 && <NoPages />}
          <div className="grid gap-4 min-[2000px]:grid-cols-2">
            {portal.pages.map((page) => (
              <Frame key={page.slug}>
                <FramePanel className="flex gap-6">
                  <div className="flex w-72 shrink-0 flex-col gap-3">
                    <div className="flex flex-col gap-0.5">
                      <a
                        href={`/design/${page.slug}`}
                        className="text-base font-semibold tracking-tight hover:underline"
                      >
                        {page.title || page.route_path}
                      </a>
                      <code className="text-muted-foreground text-xs break-all">
                        {page.route_path}
                      </code>
                    </div>
                    <p className="line-clamp-5 text-sm">
                      {page.goal_md || "The goal is not written yet."}
                    </p>
                    <Missing items={page.missing} />
                    <a
                      href={`/design/${page.slug}/changes`}
                      className="text-muted-foreground text-sm hover:underline"
                    >
                      {counts(page)}
                    </a>
                  </div>
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    {CLIENTS.map(({ client }) => (
                      <ShotView
                        key={client}
                        client={client}
                        shots={page.screenshots}
                        title={page.title}
                        className={WIDTH[client]}
                      />
                    ))}
                  </div>
                </FramePanel>
              </Frame>
            ))}
          </div>
        </div>
      )}
    </Ready>
  );
}
