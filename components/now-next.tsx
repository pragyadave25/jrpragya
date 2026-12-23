"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { countdown, formatDay, formatTime, jaipurDay, nowAndNext } from "@/lib/schedule";
import type { FestivalEvent } from "@/lib/types";
import { tidy } from "./ui";

/** The time, kept current. It starts from the server's time so that the first render matches. */
export function useNow(initial: number) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function NowNext({ events, renderedAt }: { events: FestivalEvent[]; renderedAt: number }) {
  const now = useNow(renderedAt);
  const { now: on, next } = nowAndNext(events, now);
  const rows = [
    ...on.map((item) => ({ ...item, live: true })),
    ...next.map((item) => ({ ...item, live: false })),
  ];
  if (rows.length === 0) return null;
  return (
    <section className="now-next" aria-label="On now and next">
      {rows.map(({ event, show, start, end, live }) => (
        <Link key={`${event.id}${start}`} href={`/events/${event.id}`} transitionTypes={["forward"]} className={live ? "live" : undefined}>
          <span className="state">{live ? `On now, ${countdown(end - now)} left` : `Next, in ${countdown(start - now)}`}</span>
          <strong>{tidy(event.title)}</strong>
          <span>{[
            show.label,
            `${show.day === jaipurDay(now) ? "Today" : formatDay(show.day)}, ${formatTime(show.start_time!)}`,
            show.venue?.name,
          ].filter(Boolean).join(" · ")}</span>
        </Link>
      ))}
    </section>
  );
}
