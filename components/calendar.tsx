"use client";

import { motion } from "motion/react";
import Link from "next/link";
import type { FestivalEvent } from "@/lib/types";
import { TYPES } from "@/lib/types";
import { directionsUrl, formatDay, formatTime, groupByDay } from "@/lib/schedule";
import { SaveButton, tidy } from "./ui";

export function Calendar({ events }: { events: FestivalEvent[] }) {
  const days = groupByDay(events);
  const waiting = events.filter((event) => event.performances.length === 0);
  return (
    <div className="band">
      <h1>Calendar</h1>
      {days.map(({ day, shows }) => (
        <section className="day" key={day} aria-label={formatDay(day)}>
          <h2>{formatDay(day)}</h2>
          <ul>
            {shows.map(({ event, show }, i) => (
              <motion.li key={`${event.id}-${i}`} initial={{ y: 16 }} whileInView={{ y: 0 }} viewport={{ once: true }}
                transition={{ duration: 0.4, delay: Math.min(i * 0.05, 0.3), ease: "easeOut" }}>
                <p className="time">{show.start_time ? formatTime(show.start_time) : "Time to be confirmed"}</p>
                <div>
                  <span className="kind">{TYPES[event.type]}</span>
                  <h3><Link href={`/events/${event.id}`}>{tidy(show.label ?? event.title)}</Link></h3>
                  {show.label && <p>{event.title}</p>}
                  <p>{[event.duration_minutes && `${event.duration_minutes} minutes`, event.language, event.age_limit && `Ages ${event.age_limit}+`].filter(Boolean).join(" · ")}</p>
                  <p>{show.venue
                    ? <>{show.venue.name}{directionsUrl(show.venue) && <>. <a href={directionsUrl(show.venue)!} target="_blank" rel="noreferrer">Directions</a></>}</>
                    : "Venue to be confirmed"}</p>
                </div>
                <SaveButton event={event} />
              </motion.li>
            ))}
          </ul>
        </section>
      ))}
      {waiting.length > 0 && (
        <section className="day undated" aria-label="Dates to be confirmed">
          <h2>Dates to be confirmed</h2>
          <ul>
            {waiting.map((event) => (
              <li key={event.id}>
                <div>
                  <span className="kind">{TYPES[event.type]}</span>
                  <h3><Link href={`/events/${event.id}`}>{tidy(event.title)}</Link></h3>
                </div>
                <SaveButton event={event} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
