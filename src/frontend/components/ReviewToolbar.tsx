/**
 * The Agentation toolbar, in `astro dev` only. Click an element, write a note: it goes to Colby
 * Maestro through this app's own proxy, and the agent that built the page reads it there.
 */
import { lazy, Suspense } from "react";

const Agentation = import.meta.env.DEV
  ? lazy(() => import("agentation").then((m) => ({ default: m.Agentation })))
  : () => null;

export const ReviewToolbar = () => (
  <Suspense>
    <Agentation endpoint="/api/design/agentation" />
  </Suspense>
);
