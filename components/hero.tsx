"use client";

import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { festivalDates } from "@/lib/schedule";
import type { FestivalEvent } from "@/lib/types";
import { tidy } from "./ui";

/** Three Jaipur windows. Each one opens on a different event and changes in turn. */
export function Hero({ events }: { events: FestivalEvent[] }) {
  const photos = events.filter((event) => event.image && !event.small_image);
  const [shown, setShown] = useState([0, 1, 2]);
  const [paused, setPaused] = useState(false);
  const still = useReducedMotion();
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 700], [0, 90]);
  const fast = useTransform(scrollY, [0, 700], [0, -50]);

  useEffect(() => {
    if (still || paused || photos.length < 4) return;
    let turn = 0;
    const timer = setInterval(() => {
      const slot = turn++ % 3;
      setShown((now) => now.map((photo, i) => (i === slot ? (Math.max(...now) + 1 < photos.length ? Math.max(...now) + 1
        : photos.findIndex((_, p) => !now.includes(p))) : photo)));
    }, 2600);
    return () => clearInterval(timer);
  }, [still, paused, photos.length]);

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
          <Link className="button" href="#programme">See the programme</Link>
          <Link className="button line" href="/calendar">Open the calendar</Link>
        </div>
      </div>
      <div className="windows">
        {shown.map((index, slot) => {
          const event = photos[index];
          if (!event) return null;
          return (
            <motion.div key={slot} className="window" style={{ y: still ? 0 : slot === 1 ? fast : slow }}>
              <motion.div initial={{ y: "18%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + slot * 0.15, duration: 0.8, ease: [0.2, 0.9, 0.2, 1] }}>
                <Link href={`/events/${event.id}`} aria-label={event.title}>
                  <AnimatePresence initial={false}>
                    <motion.span key={event.id} className="pane" initial={{ y: "100%" }} animate={{ y: 0 }}
                      exit={{ scale: 1.08 }} transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}>
                      <Image src={event.image!} alt="" fill sizes="(max-width: 760px) 33vw, 260px" preload={index < 3} />
                    </motion.span>
                  </AnimatePresence>
                </Link>
                <p>{tidy(event.title)}</p>
              </motion.div>
            </motion.div>
          );
        })}
        {!still && <button type="button" className="pause" onClick={() => setPaused(!paused)}>{paused ? "Play photos" : "Pause photos"}</button>}
      </div>
    </section>
  );
}
