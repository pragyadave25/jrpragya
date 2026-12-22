"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { TYPES, type EventType, type FestivalEvent } from "@/lib/types";
import { Card } from "./ui";

export function Programme({ events }: { events: FestivalEvent[] }) {
  const [type, setType] = useState<EventType | null>(null);
  const [query, setQuery] = useState("");
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = events.filter((event) => {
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
      <div className="filters" role="group" aria-label="Filter by type">
        {filters.map(([id, label]) => (
          <button key={label} type="button" aria-pressed={type === id} onClick={() => setType(id)}>
            {type === id && <motion.i layoutId="chosen" transition={{ type: "spring", duration: 0.45, bounce: 0.2 }} />}
            <span>{label} {id ? events.filter((event) => event.type === id).length : events.length}</span>
          </button>
        ))}
      </div>
      <p className="sr" role="status">{shown.length} of {events.length} events</p>
      <ul className="grid">
        <AnimatePresence mode="popLayout" initial={false}>{shown.map((event) => <Card key={event.id} event={event} />)}</AnimatePresence>
      </ul>
      {shown.length === 0 && <p>No events match. <button type="button" className="plain" onClick={() => { setQuery(""); setType(null); }}>Show all events</button></p>}
    </section>
  );
}
