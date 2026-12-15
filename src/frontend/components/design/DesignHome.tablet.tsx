/**
 * Tablet, which is mostly the Tesla browser: slow, and it crashes. So 1 picture is in the page at
 * a time, targets are large, and nothing animates. List and preview sit side by side when the
 * screen is wide, and stack when it is upright.
 */
import { useState } from "react";

import type { Client, Portal } from "@/components/design/types";

import {
  CLIENTS,
  Libraries,
  Missing,
  NoPages,
  PortalLinks,
  Ready,
  ShotView,
} from "@/components/design/parts";
import { useDesign } from "@/components/design/use-design";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";

export default function DesignHomeTablet() {
  const load = useDesign<Portal>("");
  const [slug, setSlug] = useState("");
  const [client, setClient] = useState<Client>("desktop");
  return (
    <Ready load={load}>
      {(portal) => {
        const page = portal.pages.find((p) => p.slug === slug) ?? portal.pages[0];
        if (!page) return <NoPages />;
        return (
          <div className="flex flex-col gap-4">
            <Libraries portal={portal} />
            <PortalLinks portal={portal} size="lg" />
            <div className="grid gap-4 landscape:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div className="flex min-w-0 flex-col gap-1">
                {portal.pages.map((p) => (
                  <Button
                    key={p.slug}
                    variant={p === page ? "secondary" : "ghost"}
                    aria-pressed={p === page}
                    className="h-auto min-h-14 justify-between gap-3 py-3 text-left whitespace-normal"
                    onClick={() => setSlug(p.slug)}
                  >
                    <span className="min-w-0 break-words">{p.title || p.route_path}</span>
                    {p.missing.length > 0 && (
                      <span className="text-muted-foreground text-xs">
                        {p.missing.length} missing
                      </span>
                    )}
                  </Button>
                ))}
              </div>
              <Frame>
                <FramePanel className="flex flex-col gap-4">
                  <div className="flex flex-wrap gap-2">
                    {CLIENTS.map(({ client: c, label, icon: Icon }) => (
                      <Button
                        key={c}
                        size="lg"
                        variant={c === client ? "secondary" : "ghost"}
                        aria-pressed={c === client}
                        onClick={() => setClient(c)}
                      >
                        <Icon aria-hidden="true" />
                        {label}
                      </Button>
                    ))}
                  </div>
                  <ShotView
                    client={client}
                    shots={page.screenshots}
                    title={page.title}
                    className={client === "mobile" ? "w-64" : "w-full"}
                  />
                  <p className="text-base">{page.goal_md || "The goal is not written yet."}</p>
                  <Missing items={page.missing} />
                  <Button
                    size="lg"
                    className="self-start"
                    nativeButton={false}
                    render={<a href={`/design/${page.slug}`} />}
                  >
                    Open page
                  </Button>
                </FramePanel>
              </Frame>
            </div>
          </div>
        );
      }}
    </Ready>
  );
}
