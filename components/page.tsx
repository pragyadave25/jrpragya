import { ViewTransition, type ReactNode } from "react";

const slide = { forward: "slide-forward", back: "slide-back", default: "none" } as const;

/** Slides a page in and out when a link says which way it goes. */
export function Page({ children }: { children: ReactNode }) {
  return <ViewTransition enter={slide} exit={slide} default="none"><div>{children}</div></ViewTransition>;
}
