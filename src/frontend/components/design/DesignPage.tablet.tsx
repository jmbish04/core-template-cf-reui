/**
 * Tablet, which is mostly the Tesla browser. 1 picture at a time, the story beside it when the
 * screen is wide. Old captures load only when asked for: a page of full-size images crashes it.
 */
import { useState } from "react";

import type { Client, Shot } from "@/components/design/types";
import type { DesignPageProps } from "@/components/design/views";

import { PageHeading } from "@/components/design/PageHeading";
import {
  BuiltFrom,
  ChangeLog,
  CLIENTS,
  Goal,
  Hookups,
  Journey,
  Missing,
  Mockups,
  Notes,
  Ready,
  Section,
  ShotView,
} from "@/components/design/parts";
import { usePage } from "@/components/design/use-page";
import { Button } from "@/components/ui/button";
import { shortDate } from "@/lib/format";

function OneShot({ shots, title }: { shots: Shot[]; title: string }) {
  const [client, setClient] = useState<Client>("desktop");
  return (
    <div className="flex min-w-0 flex-col gap-3">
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
        shots={shots}
        title={title}
        className={client === "mobile" ? "w-64" : "w-full"}
      />
    </div>
  );
}

export default function DesignPageTablet(props: DesignPageProps) {
  const { page, changes, sets } = usePage(props);
  const [index, setIndex] = useState(0);
  return (
    <Ready load={page}>
      {({ page: p }) => (
        <div className="flex flex-col gap-5">
          <PageHeading {...props} page={p} size="lg" />
          {props.view === "overview" && (
            <>
              <div className="grid items-start gap-5 landscape:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <OneShot shots={p.screenshots} title={p.title} />
                <div className="flex flex-col gap-4">
                  <Missing items={p.missing} />
                  <Goal page={p} />
                  <Journey page={p} />
                </div>
              </div>
              <div className="grid items-start gap-4 landscape:grid-cols-2">
                <Hookups page={p} />
                <BuiltFrom page={p} />
              </div>
              <Mockups page={p} columns="grid-cols-2" />
            </>
          )}
          {props.view === "screenshots" && (
            <Ready load={sets}>
              {({ sets: all }) => {
                const set = all[index];
                return (
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <Button
                        size="lg"
                        variant="outline"
                        disabled={index + 1 >= all.length}
                        onClick={() => setIndex(index + 1)}
                      >
                        Older
                      </Button>
                      <Button
                        size="lg"
                        variant="outline"
                        disabled={index === 0}
                        onClick={() => setIndex(index - 1)}
                      >
                        Newer
                      </Button>
                      {set && (
                        <span className="text-muted-foreground text-sm">
                          {shortDate(set.created_at)}, {index + 1} of {all.length}
                        </span>
                      )}
                    </div>
                    <OneShot shots={set?.shots ?? []} title={p.title} />
                  </div>
                );
              }}
            </Ready>
          )}
          {props.view === "changes" && (
            <Ready load={changes}>
              {(log) => (
                <div className="flex flex-col gap-4">
                  {log.open_notes.length > 0 && (
                    <Section title="Open notes">
                      <Notes notes={log.open_notes} />
                    </Section>
                  )}
                  <Section title="Changes">
                    <ChangeLog changes={log.changes} rail />
                  </Section>
                </div>
              )}
            </Ready>
          )}
        </div>
      )}
    </Ready>
  );
}
