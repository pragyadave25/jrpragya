// Writes supabase/seed.sql from data/programme.json.
import { readFileSync, writeFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../data/programme.json", import.meta.url)));
const sql = (v) =>
  v === null || v === undefined ? "null" : typeof v === "string" ? `'${v.replaceAll("'", "''")}'` : String(v);
const rows = (list, cols) => list.map((r) => `  (${cols.map((c) => sql(r[c])).join(", ")})`).join(",\n");
const upsert = (table, cols, list) =>
  list.length === 0 ? "" :
  `insert into public.${table} (${cols.join(", ")}) values\n${rows(list, cols)}\n` +
  `on conflict (id) do update set ${cols.slice(1).map((c) => `${c} = excluded.${c}`).join(", ")};\n\n`;

const venueCols = ["id", "name", "address", "latitude", "longitude"];
const eventCols = ["id", "number", "title", "type", "credit", "description", "image", "image_alt", "small_image", "note", "duration_minutes", "language", "age_limit"];
const showCols = ["event_id", "label", "day", "start_time", "end_time", "venue_id"];

writeFileSync(new URL("../supabase/seed.sql", import.meta.url),
  "-- Made by scripts/make-seed.mjs from data/programme.json.\n\n" +
  upsert("venues", venueCols, data.venues) +
  upsert("events", eventCols, data.events) +
  "-- Only fills an empty schedule, so showings edited in Supabase are kept.\n" +
  `insert into public.performances (${showCols.join(", ")})\nselect v.event_id, v.label, v.day::date, v.start_time::time, v.end_time::time, v.venue_id\nfrom (values\n` +
  rows(data.performances, showCols) +
  `\n) as v (${showCols.join(", ")})\nwhere not exists (select 1 from public.performances);\n`);
