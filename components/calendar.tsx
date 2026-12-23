"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { FestivalEvent, Performance } from "@/lib/types";
import { TYPES } from "@/lib/types";
import { directionsUrl, formatDay, formatTime, groupByDay, jaipurDay, nowAndNext } from "@/lib/schedule";
import { useNow } from "./now-next";
import { SaveButton, tidy } from "./ui";

export function Calendar({ events, renderedAt }: { events: FestivalEvent[]; renderedAt: number }) {
  const days = groupByDay(events);
  const waiting = events.filter((event) => event.performances.length === 0);
  const [day, setDay] = useState(days[0]?.day);
  const tabs = useRef<HTMLDivElement>(null);
  const now = useNow(renderedAt);
  const live = nowAndNext(events, now);
  const state = (show: Performance) => live.now.some((item) => item.show === show) ? "On now"
    : live.next.some((item) => item.show === show) ? "Next" : null;

  // Opens the day in the address, or today during the festival.
  useEffect(() => {
    const open = () => {
      const wanted = [location.hash.slice(1), jaipurDay(Date.now())].find((d) => days.some((item) => item.day === d));
      if (wanted) setDay(wanted);
    };
    open();
    addEventListener("hashchange", open);
    return () => removeEventListener("hashchange", open);
  }, []);

  function choose(next: string) {
    setDay(next);
    history.replaceState(history.state, "", `#${next}`);
  }
  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const index = (days.findIndex((d) => d.day === day) + step + days.length) % days.length;
    choose(days[index].day);
    tabs.current?.querySelectorAll("button")[index].focus();
  }

  return (
    <div className="band">
      <h1>Calendar</h1>
      {days.length > 1 && (
        <div className="tabs" role="tablist" aria-label="Festival days" ref={tabs} onKeyDown={onKeyDown}>
          {days.map((d) => {
            const [weekday, date] = formatDay(d.day, "short").split(" ");
            return (
              <button key={d.day} type="button" role="tab" id={`tab-${d.day}`} aria-controls={`day-${d.day}`} aria-label={formatDay(d.day)}
                aria-selected={day === d.day} tabIndex={day === d.day ? 0 : -1} onClick={() => choose(d.day)}>
                {day === d.day && <motion.i layoutId="chosen-day" transition={{ type: "spring", duration: 0.45, bounce: 0.15 }} />}
                <span>{weekday}</span><strong>{date}</strong>
              </button>
            );
          })}
        </div>
      )}
      {days.map(({ day: id, shows }) => (
        <section className="day" key={id} id={`day-${id}`} hidden={id !== day}
          {...(days.length > 1 ? { role: "tabpanel", "aria-labelledby": `tab-${id}` } : { "aria-label": formatDay(id) })}>
          <h2>{formatDay(id)}</h2>
          <ul>
            {shows.map(({ event, show }, i) => (
              <motion.li key={`${event.id}-${i}`} className={state(show) === "On now" ? "live" : undefined} initial={{ y: 16 }} whileInView={{ y: 0 }} viewport={{ once: true }}
                transition={{ duration: 0.4, delay: Math.min(i * 0.05, 0.3), ease: "easeOut" }}>
                <p className="time">{show.start_time ? formatTime(show.start_time) : "Time to be confirmed"}
                  {state(show) && <span className="state">{state(show)}</span>}</p>
                <div>
                  <span className="kind">{TYPES[event.type]}</span>
                  <h3><Link href={`/events/${event.id}`} transitionTypes={["forward"]}>{tidy(show.label ?? event.title)}</Link></h3>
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
                  <h3><Link href={`/events/${event.id}`} transitionTypes={["forward"]}>{tidy(event.title)}</Link></h3>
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
