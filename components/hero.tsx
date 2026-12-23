"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { festivalDates, formatDay, groupByDay, whenLine } from "@/lib/schedule";
import type { FestivalEvent } from "@/lib/types";
import { passesUrl } from "@/lib/config";
import { tidy } from "./ui";

/** Where to centre a photo whose subject the narrow window would cut off. */
const FOCUS: Record<string, string> = { silhouettes: "80% 50%" };

/** Three Jaipur windows. They change in turn, or open on one day's shows when a visitor picks a day. */
export function Hero({ events }: { events: FestivalEvent[] }) {
  const [day, setDay] = useState<string | null>(null);
  const [shown, setShown] = useState([0, 1, 2]);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 700], [0, 90]);
  const fast = useTransform(scrollY, [0, 700], [0, -50]);
  const days = groupByDay(events);
  const photos = (day ? days.find((d) => d.day === day)!.shows.map(({ event }) => event) : events)
    .filter((event) => event.image && !event.small_image);
  const count = photos.length;

  useEffect(() => {
    if (still || paused || count < 4) return;
    let turn = 0;
    const timer = setInterval(() => {
      const slot = turn++ % 3;
      setShown((now) => {
        let photo = (now[(slot + 2) % 3] + 1) % count;
        while (now.includes(photo)) photo = (photo + 1) % count;
        return now.map((old, i) => (i === slot ? photo : old));
      });
    }, 2600);
    return () => clearInterval(timer);
  }, [still, paused, count, day]);

  return (
    <section className="hero">
      <div className="hero-text">
        <h1>{["Jairangam", "2026"].map((word, w) => (
          <span key={word} className="word" aria-hidden="true">
            {[...word].map((letter, i) => (
              <motion.span key={i} initial={{ y: "105%" }} animate={{ y: 0 }}
                transition={{ delay: 0.1 + w * 0.25 + i * 0.035, duration: 0.6, ease: [0.2, 0.9, 0.2, 1] }}>{letter}</motion.span>
            ))}
          </span>
        ))}<span className="sr">Jairangam 2026</span></h1>
        <p>{[festivalDates(events), `${events.length} plays, performances, walks and talks in Jaipur.`].filter(Boolean).join(". ")}</p>
        <div className="actions">
          <a className="button" href={passesUrl} target="_blank" rel="noreferrer">Get passes</a>
          <Link className="button line" href={day ? `/calendar#${day}` : "#programme"}>{day ? `See all of ${formatDay(day).split(" ")[0]}` : "See the programme"}</Link>
        </div>
        <div className="day-picker" role="group" aria-label="Show photos from one day">
          {days.map((d) => {
            const [weekday, date] = formatDay(d.day, "short").split(" ");
            return (
              <button key={d.day} type="button" aria-pressed={day === d.day} aria-label={formatDay(d.day)}
                onClick={() => { setDay(day === d.day ? null : d.day); setShown([0, 1, 2]); }}>
                <span>{weekday}</span><strong>{date}</strong>
              </button>
            );
          })}
        </div>
      </div>
      <div className="windows">
        {shown.map((index, slot) => {
          const event = photos[index];
          if (!event) return null;
          return (
            <motion.div key={slot} className="window" style={{ y: still ? 0 : slot === 1 ? fast : slow }}>
              <motion.div initial={{ y: "18%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + slot * 0.15, duration: 0.8, ease: [0.2, 0.9, 0.2, 1] }}>
                <Link href={`/events/${event.id}`} transitionTypes={["forward"]} aria-label={event.title}>
                  <AnimatePresence initial={false}>
                    <motion.span key={event.id} className="pane" initial={{ y: "100%" }} animate={{ y: 0 }}
                      exit={{ scale: 1.08 }} transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}>
                      <Image src={event.image!} alt="" fill sizes="(max-width: 760px) 33vw, 260px" preload={index < 3}
                        style={{ objectPosition: FOCUS[event.id] }} />
                    </motion.span>
                  </AnimatePresence>
                </Link>
                <p>{tidy(event.title)}{day && <small>{whenLine(event, day).split(", ")[1]}</small>}</p>
              </motion.div>
            </motion.div>
          );
        })}
        {!still && count > 3 && <button type="button" className="pause" onClick={() => setPaused(!paused)}>{paused ? "Play photos" : "Pause photos"}</button>}
      </div>
    </section>
  );
}
