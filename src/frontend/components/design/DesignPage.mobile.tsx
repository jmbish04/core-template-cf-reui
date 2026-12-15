import type { Shot } from "@/components/design/types";
import type { DesignPageProps } from "@/components/design/views";

/** Mobile: one column in reading order, and the phone picture comes first. Landscape uses 2 columns. */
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

const WIDTH = { desktop: "w-[90%]", tablet: "w-[75%]", mobile: "w-[55%] landscape:w-[25%]" };
const PHONE_FIRST = [...CLIENTS].reverse();

const Swipe = ({ shots, title }: { shots: Shot[]; title: string }) => (
  <div className="flex snap-x snap-mandatory items-start gap-3 overflow-x-auto overscroll-x-contain">
    {PHONE_FIRST.map(({ client }) => (
      <ShotView
        key={client}
        client={client}
        shots={shots}
        title={title}
        className={`${WIDTH[client]} shrink-0 snap-start`}
      />
    ))}
  </div>
);

export default function DesignPageMobile(props: DesignPageProps) {
  const { page, changes, sets } = usePage(props);
  return (
    <Ready load={page}>
      {({ page: p }) => (
        <div className="flex min-w-0 flex-col gap-4">
          <PageHeading {...props} page={p} size="lg" />
          {props.view === "overview" && (
            <>
              <Missing items={p.missing} />
              <Swipe shots={p.screenshots} title={p.title} />
              <div className="grid items-start gap-4 landscape:grid-cols-2">
                <Goal page={p} />
                <Journey page={p} />
                <Hookups page={p} />
                <BuiltFrom page={p} />
              </div>
              <Mockups page={p} columns="landscape:grid-cols-2" />
            </>
          )}
          {props.view === "screenshots" && (
            <Ready load={sets}>
              {({ sets: all }) =>
                all.length === 0 ? (
                  <Swipe shots={[]} title={p.title} />
                ) : (
                  all.map((set) => (
                    <Section key={set.set_id} title={shortDate(set.created_at)}>
                      <Swipe shots={set.shots} title={p.title} />
                    </Section>
                  ))
                )
              }
            </Ready>
          )}
          {props.view === "changes" && (
            <Ready load={changes}>
              {(log) => (
                <>
                  {log.open_notes.length > 0 && (
                    <Section title="Open notes">
                      <Notes notes={log.open_notes} />
                    </Section>
                  )}
                  <Section title="Changes">
                    <ChangeLog changes={log.changes} rail={false} />
                  </Section>
                </>
              )}
            </Ready>
          )}
        </div>
      )}
    </Ready>
  );
}
