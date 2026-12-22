import { createClient } from "@supabase/supabase-js";
import local from "@/data/programme.json";
import { supabaseConfig } from "./config";
import type { FestivalEvent, Performance } from "./types";

const bySchedule = (a: Performance, b: Performance) =>
  a.day.localeCompare(b.day) || (a.start_time ?? "99").localeCompare(b.start_time ?? "99");

function localProgramme(): FestivalEvent[] {
  return local.events.map((event) => ({
    ...(event as Omit<FestivalEvent, "performances">),
    performances: (local.performances as (Omit<Performance, "venue"> & { venue_id: string | null })[])
      .filter((show) => show.event_id === event.id)
      .map(({ venue_id, ...show }) => ({
        ...show,
        venue: (local.venues as NonNullable<Performance["venue"]>[]).find((v) => v.id === venue_id) ?? null,
      }))
      .sort(bySchedule),
  }));
}

/**
 * Reads the programme from Supabase. Before Supabase is set up, it uses the
 * copy in data/programme.json. If Supabase is set up but fails, this throws,
 * so that Next.js keeps serving the last good page and not an old schedule.
 */
export async function getProgramme(): Promise<FestivalEvent[]> {
  if (!supabaseConfig) return localProgramme();
  const supabase = createClient(supabaseConfig.url, supabaseConfig.key, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("events")
    .select("id, number, title, type, credit, description, image, image_alt, small_image, note, duration_minutes, language, age_limit, performances(event_id, label, day, start_time, end_time, venue:venues(id, name, address, latitude, longitude))")
    .order("number");
  if (error) throw new Error(`Could not read the programme: ${error.message}`);
  const events = data as unknown as FestivalEvent[];
  for (const event of events) event.performances.sort(bySchedule);
  return events;
}

export async function getEvent(slug: string) {
  return (await getProgramme()).find((event) => event.id === slug);
}
