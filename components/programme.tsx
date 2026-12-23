"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { TYPES, type EventType, type FestivalEvent } from "@/lib/types";
import { formatDay, groupByDay } from "@/lib/schedule";
import { Card } from "./ui";

export function Programme({ events }: { events: FestivalEvent[] }) {
  const [type, setType] = useState<EventType | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const days = groupByDay(events).map((d) => d.day);
  const onDay = events.filter((event) => !day || event.performances.some((show) => show.day === day));
  const shown = onDay.filter((event) => {
    const text = `${event.title} ${event.credit ?? ""} ${event.description ?? ""}`.toLowerCase();
    return (!type || event.type === type) && words.every((word) => text.includes(word));
  });
  const filters: [EventType | null, string][] = [[null, "All"], ...Object.entries(TYPES) as [EventType, string][]];

  return (
    <section className="band" id="programme">
      <div className="list-head">
        <h2>Programme</h2>
        <label className="search"><span className="sr">Search the programme</span>
          <input id="search" type="search" placeholder="Search titles and artists" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>
      {days.length > 1 && (
        <div className="day-picker wide" role="group" aria-label="Filter by day">
          {[null, ...days].map((id) => (
            <button key={id ?? "all"} type="button" aria-pressed={day === id} onClick={() => setDay(id)}>
              {id ? formatDay(id, "short").replace(/ \w+$/, "") : "All days"}
            </button>
          ))}
        </div>
      )}
      <div className="filters" role="group" aria-label="Filter by type">
        {filters.map(([id, label]) => (
          <button key={label} type="button" aria-pressed={type === id} onClick={() => setType(id)}>
            {type === id && <motion.i layoutId="chosen" transition={{ type: "spring", duration: 0.45, bounce: 0.2 }} />}
            <span>{label} {id ? onDay.filter((event) => event.type === id).length : onDay.length}</span>
          </button>
        ))}
      </div>
      <p className="sr" role="status">{shown.length} of {events.length} events</p>
      <ul className="grid">
        <AnimatePresence mode="popLayout" initial={false}>{shown.map((event) => <Card key={event.id} event={event} day={day} />)}</AnimatePresence>
      </ul>
      {shown.length === 0 && <p>No events match. <button type="button" className="plain" onClick={() => { setQuery(""); setType(null); setDay(null); }}>Show all events</button></p>}
    </section>
  );
}
