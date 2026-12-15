/**
 * Pieces all 3 layouts of the design portal share. A piece holds no page layout: the 3
 * `*.desktop`, `*.tablet` and `*.mobile` files decide where each one goes and how big it is.
 */
import {
  ExternalLinkIcon,
  FileTextIcon,
  ImageOffIcon,
  MonitorIcon,
  SmartphoneIcon,
  TabletIcon,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import type { Change, Client, Note, PageDetail, Portal, Shot } from "@/components/design/types";
import type { Loaded } from "@/components/design/use-design";

import { ErrorState } from "@/components/common";
import { DeviceFrame } from "@/components/eldoraui/device-frame";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiSend } from "@/lib/api";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const CLIENTS: { client: Client; label: string; icon: LucideIcon }[] = [
  { client: "desktop", label: "Desktop", icon: MonitorIcon },
  { client: "tablet", label: "Tablet", icon: TabletIcon },
  { client: "mobile", label: "Mobile", icon: SmartphoneIcon },
];

/** One client's picture. A missing one says so: an empty frame would read as a blank page. */
export function ShotView({
  client,
  shots,
  title,
  className,
}: {
  client: Client;
  shots: Shot[];
  title: string;
  className?: string;
}) {
  const { label } = CLIENTS.find((c) => c.client === client)!;
  const shot = shots.find((s) => s.client === client);
  return (
    <figure className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <DeviceFrame client={client}>
        {shot ? (
          <a href={shot.image_url} target="_blank" rel="noreferrer" className="block size-full">
            <img
              src={shot.image_url}
              alt={`${title} on ${label.toLowerCase()}`}
              loading="lazy"
              decoding="async"
              className="size-full object-cover object-top"
            />
          </a>
        ) : (
          <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-1.5 text-center text-xs">
            <ImageOffIcon className="size-4" aria-hidden="true" />
            No screenshot
          </div>
        )}
      </DeviceFrame>
      <figcaption className="text-muted-foreground text-xs">
        {label}
        {shot && ` · ${shortDate(shot.captured_at)}`}
      </figcaption>
    </figure>
  );
}

export function Missing({ items }: { items: string[] }) {
  if (items.length === 0) return <Badge variant="success-light">Complete</Badge>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge key={item} variant="warning-light">
          No {item.split(":").reverse().join(" ")}
        </Badge>
      ))}
    </div>
  );
}

export function PortalLinks({ portal, size = "sm" }: { portal: Portal; size?: "sm" | "lg" }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" size={size} nativeButton={false} render={<a href="/design.md" />}>
        <FileTextIcon aria-hidden="true" />
        design.md
      </Button>
      <Button
        variant="outline"
        size={size}
        nativeButton={false}
        render={<a href={portal.project.url} target="_blank" rel="noreferrer" />}
      >
        <ExternalLinkIcon aria-hidden="true" />
        Maestro project
      </Button>
    </div>
  );
}

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export const counts = (page: Portal["pages"][number]) =>
  `${count(page.change_count, "change")} · ${count(page.open_note_count, "open note")}`;

export function Libraries({ portal }: { portal: Portal }) {
  if (portal.libraries.length === 0)
    return (
      <p className="text-muted-foreground max-w-prose text-sm">
        No libraries recorded. An agent adds them with{" "}
        <code className="break-all">PUT /api/design/{portal.project.key}/libraries</code> in Colby
        Maestro.
      </p>
    );
  return (
    <div className="flex flex-wrap gap-1.5">
      {portal.libraries.map((lib) => (
        <Badge key={lib.name} variant="secondary">
          {lib.name} · {lib.role.replace(/_/g, " ")}
        </Badge>
      ))}
    </div>
  );
}

export function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
        {note && <FrameDescription>{note}</FrameDescription>}
      </FrameHeader>
      <FramePanel>{children}</FramePanel>
    </Frame>
  );
}

const NotWritten = ({ what }: { what: string }) => (
  <p className="text-muted-foreground text-sm">
    {what} is not written yet. An agent adds it through Colby Maestro.
  </p>
);

export function Goal({ page }: { page: PageDetail }) {
  return (
    <Section title="Goal">
      {page.goal_md ? (
        <p className="max-w-prose text-sm whitespace-pre-line">{page.goal_md}</p>
      ) : (
        <NotWritten what="The goal" />
      )}
    </Section>
  );
}

export function Journey({ page }: { page: PageDetail }) {
  return (
    <Section
      title="User journey"
      note={page.journey_issue ? undefined : "No issue tracks this journey"}
    >
      {page.journey.length === 0 ? (
        <NotWritten what="The journey" />
      ) : (
        <ol className="flex flex-col gap-3">
          {page.journey.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="text-muted-foreground tabular-nums">{i + 1}</span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{step.does}</span>
                <span className="text-muted-foreground">{step.sees}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
      {page.journey_issue && (
        <a
          href={page.journey_issue.url}
          target="_blank"
          rel="noreferrer"
          className="text-primary mt-3 block text-sm hover:underline"
        >
          #{page.journey_issue.issue_id} {page.journey_issue.title}
        </a>
      )}
    </Section>
  );
}

export function Hookups({ page }: { page: PageDetail }) {
  return (
    <Section title="Hookups" note="The API calls this page makes">
      {page.hookups.length === 0 ? (
        <NotWritten what="The list of hookups" />
      ) : (
        <ul className="flex flex-col gap-3">
          {page.hookups.map((h) => (
            <li key={`${h.method} ${h.path}`} className="flex min-w-0 flex-col gap-1 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <Badge variant="info-light">{h.method}</Badge>
                <code className="min-w-0 break-all">{h.path}</code>
              </span>
              <span className="text-muted-foreground">{h.purpose}</span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

export function BuiltFrom({ page }: { page: PageDetail }) {
  return (
    <Section title="Built from">
      <div className="flex flex-col gap-4 text-sm">
        {page.blocks.length === 0 ? (
          <NotWritten what="The list of blocks" />
        ) : (
          <ul className="flex flex-col gap-2">
            {page.blocks.map((b) => (
              <li key={b.registry + b.item + b.used_for}>
                <a
                  href={b.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium hover:underline"
                >
                  {b.registry}/{b.item}
                </a>{" "}
                <span className="text-muted-foreground">{b.used_for}</span>
              </li>
            ))}
          </ul>
        )}
        <ul className="flex flex-col gap-2">
          {CLIENTS.map(({ client, label, icon: Icon }) => (
            <li key={client} className="flex min-w-0 items-start gap-2">
              <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" aria-label={label} />
              {page.layouts[client] ? (
                <code className="min-w-0 break-all">{page.layouts[client]}</code>
              ) : (
                <Badge variant="warning-light">No {label.toLowerCase()} layout</Badge>
              )}
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

export function Mockups({ page, columns }: { page: PageDetail; columns: string }) {
  return (
    <Section title="Mockups" note="Sketches from Stitch. The flow counts, not the colours">
      {page.mockups.length === 0 ? (
        <NotWritten what="A mockup" />
      ) : (
        <div className={cn("grid gap-4", columns)}>
          {page.mockups.map((m) => (
            <a
              key={m.image_url}
              href={m.stitch_url || m.image_url}
              target="_blank"
              rel="noreferrer"
              className="flex flex-col gap-1.5"
            >
              <img
                src={m.image_url}
                alt={`Mockup, ${m.client || "client not recorded"}`}
                loading="lazy"
                className="bg-muted aspect-[4/3] w-full object-contain"
              />
              <span className="text-muted-foreground text-xs">
                {m.client || "Client not recorded"} · {shortDate(m.created_at)}
              </span>
            </a>
          ))}
        </div>
      )}
    </Section>
  );
}

const NOTE: Record<Note["status"], BadgeProps["variant"]> = {
  pending: "warning-light",
  acknowledged: "info-light",
  resolved: "success-light",
  dismissed: "secondary",
};

export function Notes({ notes }: { notes: Note[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {notes.map((n) => (
        <li key={n.note_id} className="flex min-w-0 flex-col gap-1 text-sm">
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant={NOTE[n.status]}>{n.status}</Badge>
            <span className="text-muted-foreground min-w-0 break-words text-xs">
              {[n.element, n.client].filter(Boolean).join(" · ")}
            </span>
          </span>
          <span className="break-words">{n.comment}</span>
          {n.resolution && (
            <span className="text-muted-foreground break-words">{n.resolution}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** ReUI Pro `timeline-5` grammar. `rail` puts the dates in their own column, for wide layouts. */
export function ChangeLog({ changes, rail }: { changes: Change[]; rail: boolean }) {
  if (changes.length === 0) return <NotWritten what="The change log" />;
  return (
    <Timeline defaultValue={1} className="w-full">
      {changes.map((c, i) => (
        <TimelineItem
          key={c.change_id}
          step={i + 1}
          className={cn(
            "group-data-[orientation=vertical]/timeline:not-last:pb-8",
            rail && "group-data-[orientation=vertical]/timeline:ms-32",
          )}
        >
          <TimelineHeader>
            <TimelineSeparator />
            <TimelineDate
              dateTime={c.created_at}
              className={cn(
                rail &&
                  "group-data-[orientation=vertical]/timeline:absolute group-data-[orientation=vertical]/timeline:-left-32 group-data-[orientation=vertical]/timeline:w-20 group-data-[orientation=vertical]/timeline:text-right",
              )}
            >
              {shortDate(c.created_at)}
            </TimelineDate>
            <TimelineTitle>{c.summary}</TimelineTitle>
            <TimelineIndicator />
          </TimelineHeader>
          <TimelineContent className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{c.kind}</Badge>
              {c.pr ? (
                <a
                  href={c.pr.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary text-sm hover:underline"
                >
                  PR {c.pr.number}
                </a>
              ) : (
                <Badge variant="warning-light">No PR</Badge>
              )}
              {c.issue ? (
                <a
                  href={c.issue.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary text-sm hover:underline"
                >
                  #{c.issue.issue_id}
                </a>
              ) : (
                <Badge variant="warning-light">No issue</Badge>
              )}
            </div>
            {c.notes.length > 0 && <Notes notes={c.notes} />}
          </TimelineContent>
        </TimelineItem>
      ))}
    </Timeline>
  );
}

/** The sign-in, loading and error states, then the content. */
export function Ready<T>({
  load,
  children,
}: {
  load: Loaded<T>;
  children: (data: T) => ReactNode;
}) {
  if (load.signedOut) return <SignIn onDone={load.retry} />;
  if (load.error) return <ErrorState message={load.error} onRetry={load.retry} />;
  if (!load.data)
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  return <>{children(load.data)}</>;
}

export function NoPages() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ImageOffIcon />
        </EmptyMedia>
        <EmptyTitle>No pages recorded</EmptyTitle>
        <EmptyDescription>
          An agent records each page in Colby Maestro. It then shows here.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function SignIn({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  return (
    <form
      className="flex max-w-sm flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const apiKey = String(new FormData(e.currentTarget).get("key") ?? "");
        apiSend("POST", "auth/login", { apiKey }).then(onDone, (err: Error) =>
          setError(err.message),
        );
      }}
    >
      <Field>
        <FieldLabel htmlFor="design-key">Access key</FieldLabel>
        <Input
          id="design-key"
          name="key"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      <Button type="submit" className="self-start">
        Sign in
      </Button>
    </form>
  );
}
