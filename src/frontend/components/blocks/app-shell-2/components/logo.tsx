import { cn } from "@/lib/utils"

/** The app's own mark, the same file as the browser tab. `scripts/make-favicon.mjs` makes it. */
export function Logo({ className }: { className?: string }) {
  return <img src="/favicon.svg" alt="" className={cn("size-7 shrink-0", className)} />
}

