"use client";

import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { demoAccount } from "@/lib/config";
import type { FestivalEvent } from "@/lib/types";
import { TYPES } from "@/lib/types";
import { whenLine } from "@/lib/schedule";
import { useAccount } from "./account";

/** Keeps a spaced colon, as in "Swang : Jas Ki Tas", from starting a line. */
export const tidy = (title: string) => title.replace(" :", "\u00a0:");

export function Header() {
  const path = usePathname();
  const { user, saved } = useAccount();
  const link = (href: string, label: string) =>
    <Link href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>;
  return (
    <header>
      <Link className="logo" href="/">Jairangam</Link>
      <nav aria-label="Main">
        {link("/calendar", "Calendar")}
        {link("/saved", saved.size ? `Saved (${saved.size})` : "Saved")}
        {link("/account", user ? "Account" : demoAccount ? "Demo" : "Sign up")}
      </nav>
    </header>
  );
}

export function Picture({ event, priority = false }: { event: FestivalEvent; priority?: boolean }) {
  if (!event.image) return <div className="pic arch-only" aria-hidden="true"><i /></div>;
  // The same name on two pages makes the photo travel from one to the other.
  return (
    <ViewTransition name={`photo-${event.id}`} share="photo" default="none"><div className={event.small_image ? "pic portrait" : "pic"}>
      <Image src={event.image} alt={event.image_alt ?? ""} width={1030} height={event.small_image ? 1030 : 920}
        sizes={event.small_image ? "200px" : "(max-width: 760px) 100vw, 640px"} preload={priority} />
    </div></ViewTransition>
  );
}

export function SaveButton({ event, label = false }: { event: FestivalEvent; label?: boolean }) {
  const { saved, toggle } = useAccount();
  const on = saved.has(event.id);
  return (
    <motion.button type="button" className={label ? "save wide" : "save"} aria-pressed={on}
      aria-label={label ? undefined : `Save ${event.title}`} whileTap={{ scale: 0.88 }} onClick={() => toggle(event.id)}>
      <span className="heart">
        <motion.svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"
          animate={{ scale: on ? [1, 1.45, 1] : 1 }} transition={{ duration: 0.35 }}>
          <path d="M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z"
            fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </motion.svg>
        <AnimatePresence>
          {on && <motion.i initial={{ scale: 0.4, opacity: 0.8 }} animate={{ scale: 2, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />}
        </AnimatePresence>
      </span>
      {label && (on ? "Saved" : "Save")}
    </motion.button>
  );
}

export function Card({ event, day }: { event: FestivalEvent; day?: string | null }) {
  return (
    <motion.li layout="position" className="card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.35, ease: "easeOut" }}>
      <Link href={`/events/${event.id}`} transitionTypes={["forward"]}>
        <Picture event={event} />
        <span className="kind">{TYPES[event.type]}</span>
        <h3>{tidy(event.title)}</h3>
        {event.credit && <p>{event.credit}</p>}
        <p className="when">{[event.note, whenLine(event, day)].filter(Boolean).join(". ")}</p>
      </Link>
      <SaveButton event={event} />
    </motion.li>
  );
}
