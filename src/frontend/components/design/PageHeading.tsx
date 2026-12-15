import type { PageDetail } from "@/components/design/types";

import { VIEWS, type DesignPageProps } from "@/components/design/views";
import { Button } from "@/components/ui/button";

/** Title, route and the 3 view links. `size` follows the layout: a thumb needs more than a mouse. */
export function PageHeading({
  page,
  slug,
  view,
  size,
}: DesignPageProps & { page: PageDetail; size: "sm" | "lg" }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h1 className="text-xl font-semibold tracking-tight">{page.title || page.route_path}</h1>
        <a
          href={page.route_path}
          className="text-muted-foreground text-sm break-all hover:underline"
        >
          {page.route_path}
        </a>
      </div>
      <nav aria-label="Page views" className="flex flex-wrap gap-1">
        {VIEWS.map((v) => (
          <Button
            key={v.view}
            size={size}
            variant={v.view === view ? "secondary" : "ghost"}
            nativeButton={false}
            render={
              <a
                href={`/design/${slug}${v.path}`}
                aria-current={v.view === view ? "page" : undefined}
              />
            }
          >
            {v.label}
          </Button>
        ))}
      </nav>
    </div>
  );
}
