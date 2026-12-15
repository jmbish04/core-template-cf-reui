import type { Shot } from "@/components/design/types";
import type { DesignPageProps } from "@/components/design/views";

/** Desktop: the 3 clients across the top at true relative size, details in as many columns as fit. */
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
import { shortDate } from "@/lib/format";

// The shares are the shapes of the 3 devices, so all 3 stand equally tall.
const WIDTH = { desktop: "flex-[16.4]", tablet: "flex-[13.1]", mobile: "flex-[4.95]" };

const Trio = ({ shots, title }: { shots: Shot[]; title: string }) => (
  <div className="flex items-start gap-6">
    {CLIENTS.map(({ client }) => (
      <ShotView
        key={client}
        client={client}
        shots={shots}
        title={title}
        className={WIDTH[client]}
      />
    ))}
  </div>
);

export default function DesignPageDesktop(props: DesignPageProps) {
  const { page, changes, sets } = usePage(props);
  return (
    <Ready load={page}>
      {({ page: p }) => (
        <div className="flex flex-col gap-6">
          <PageHeading {...props} page={p} size="sm" />
          {props.view === "overview" && (
            <>
              <Missing items={p.missing} />
              <Trio shots={p.screenshots} title={p.title} />
              <div className="grid items-start gap-4 lg:grid-cols-2 min-[2000px]:grid-cols-4">
                <Goal page={p} />
                <Journey page={p} />
                <Hookups page={p} />
                <BuiltFrom page={p} />
              </div>
              <Mockups page={p} columns="grid-cols-3 min-[2000px]:grid-cols-6" />
            </>
          )}
          {props.view === "screenshots" && (
            <Ready load={sets}>
              {({ sets: all }) =>
                all.length === 0 ? (
                  <Trio shots={[]} title={p.title} />
                ) : (
                  all.map((set) => (
                    <Section
                      key={set.set_id}
                      title={shortDate(set.created_at)}
                      note={
                        set.git_sha ? `Commit ${set.git_sha.slice(0, 7)}` : "Commit not recorded"
                      }
                    >
                      <Trio shots={set.shots} title={p.title} />
                    </Section>
                  ))
                )
              }
            </Ready>
          )}
          {props.view === "changes" && (
            <Ready load={changes}>
              {(log) => (
                <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                  <Section title="Changes">
                    <ChangeLog changes={log.changes} rail />
                  </Section>
                  <Section title="Open notes" note="Written on the page with Agentation">
                    {log.open_notes.length ? (
                      <Notes notes={log.open_notes} />
                    ) : (
                      <p className="text-muted-foreground text-sm">No open notes.</p>
                    )}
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
