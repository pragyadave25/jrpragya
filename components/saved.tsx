"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { demoAccount } from "@/lib/config";
import type { FestivalEvent } from "@/lib/types";
import { whenLine } from "@/lib/schedule";
import { useAccount, type Remind } from "./account";
import { Picture, SaveButton, tidy } from "./ui";

export function Saved({ events }: { events: FestivalEvent[] }) {
  const { ready, user, saved, setReminder } = useAccount();
  const mine = events.filter((event) => saved.has(event.id));
  return (
    <div className="band">
      <h1>Saved events</h1>
      {!ready ? <p>Loading your events…</p>
        : !user ? (
          <div className="empty">
            <p>{demoAccount
              ? "Try a demo account to keep a list of events in this browser."
              : "Sign up to keep a list of events and get an email before each one starts."}</p>
            <Link className="button" href="/account">{demoAccount ? "Try the demo account" : "Sign up or sign in"}</Link>
          </div>
        ) : mine.length === 0 ? (
          <div className="empty">
            <p>Nothing saved yet. Tap the heart on any event to keep it here.</p>
            <Link className="button" href="/#programme">See the programme</Link>
          </div>
        ) : (
          <ul className="saved">
            <AnimatePresence>
              {mine.map((event) => (
                <motion.li key={event.id} layout exit={{ opacity: 0, x: -40 }}>
                  <Picture event={event} />
                  <div>
                    <h2><Link href={`/events/${event.id}`} transitionTypes={["forward"]}>{tidy(event.title)}</Link></h2>
                    <p>{whenLine(event)}</p>
                    <label htmlFor={`remind-${event.id}`}>Email reminder</label>
                    <select id={`remind-${event.id}`} value={saved.get(event.id) ?? ""}
                      onChange={(e) => setReminder(event.id, (Number(e.target.value) || null) as Remind)}>
                      <option value="60">1 hour before</option>
                      <option value="180">3 hours before</option>
                      <option value="1440">1 day before</option>
                      <option value="">No reminder</option>
                    </select>
                    {demoAccount && <p className="hint">Demo only. No email will be sent.</p>}
                    {!demoAccount && !event.performances.some((show) => show.start_time) && saved.get(event.id) &&
                      <p className="hint">This starts working once the time is announced.</p>}
                  </div>
                  <SaveButton event={event} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
    </div>
  );
}
