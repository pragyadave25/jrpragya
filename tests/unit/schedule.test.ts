import { expect, test } from "vitest";
import data from "@/data/programme.json";
import { calendarFile, countdown, directionsUrl, formatDay, formatTime, groupByDay, jaipurDay, nowAndNext, whenLine } from "@/lib/schedule";
import { safePath } from "@/lib/safe-path";
import type { FestivalEvent, Performance } from "@/lib/types";

const show = (over: Partial<Performance> = {}): Performance =>
  ({ event_id: "a", label: null, day: "2026-12-25", start_time: "19:00:00", end_time: null, venue: null, ...over });
const event = (performances: Performance[], title = "A play"): FestivalEvent => ({
  id: "a", number: 1, title, type: "theatre", credit: "Directed by Someone", description: "", image: null,
  image_alt: null, small_image: false, note: null, duration_minutes: null, language: null, age_limit: null, performances,
});

test("every event is scheduled, and no two share a room and time", () => {
  expect(data.events.map((e) => e.number)).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
  expect(new Set(data.performances.map((s) => s.event_id)).size).toBe(21);
  const slots = data.performances.map((s) => `${s.day} ${s.start_time} ${s.venue_id}`);
  expect(new Set(slots).size).toBe(25);
  for (const s of data.performances) expect(data.venues.some((v) => v.id === s.venue_id)).toBe(true);
});

test("days and times read naturally", () => {
  expect(formatDay("2026-12-25")).toBe("Friday 25 December");
  expect(["00:15", "12:00:00", "19:05"].map(formatTime)).toEqual(["12:15 am", "12:00 pm", "7:05 pm"]);
  expect(whenLine(event([]))).toBe("Date to be confirmed");
  expect(whenLine(event([show({ start_time: null })]))).toBe("Fri 25 Dec, time to be confirmed");
});

test("showings group by day, untimed ones last", () => {
  const days = groupByDay([event([show({ day: "2026-12-26" }), show({ start_time: null }), show({ start_time: "11:00" })])]);
  expect(days.map((d) => [d.day, d.shows.map((s) => s.show.start_time)])).toEqual([
    ["2026-12-25", ["11:00", null]], ["2026-12-26", ["19:00:00"]],
  ]);
});

test("directions use the map point or address, and are left out without either", () => {
  const venue = { id: "v", name: "Hall & Stage", address: "MI Road", latitude: null, longitude: null };
  expect(directionsUrl(venue)).toContain("destination=MI%20Road");
  expect(directionsUrl({ ...venue, address: null })).toBeNull();
  expect(directionsUrl({ ...venue, latitude: 26.9, longitude: 75.8 })).toContain("destination=26.9%2C75.8");
});

test("calendar files use Jaipur time, short lines and escaped text", () => {
  const file = calendarFile(event([show({ end_time: "00:30" })], "Songs; poems, प्रेम ".repeat(6)), "https://x.test");
  expect(file).toContain("DTSTART:20261225T133000Z");
  expect(file).toContain("DTEND:20261225T190000Z"); // half past midnight, the next day in Jaipur
  expect(file).toContain("TRIGGER:-PT3H");
  expect(file).toContain("Songs\\; poems\\,");
  for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});

test("an untimed showing is an all-day entry with no alarm", () => {
  const file = calendarFile(event([show({ start_time: null })]), "https://x.test");
  expect(file).toContain("DTSTART;VALUE=DATE:20261225");
  expect(file).not.toContain("VALARM");
});

test("sign-in only returns to this site", () => {
  expect(safePath("/events/knockers")).toBe("/events/knockers");
  for (const bad of [null, "https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)"]) {
    expect(safePath(bad)).toBe("/saved");
  }
});

test("on now and next follow Jaipur time", () => {
  const plays = [event([show({ start_time: "19:00", end_time: "20:30" }), show({ day: "2026-12-26", start_time: "11:00" })])];
  const at = (time: string) => {
    const { now, next } = nowAndNext(plays, Date.parse(`${time}+05:30`));
    return [now.map((s) => s.show.day), next.map((s) => s.show.day)];
  };
  expect(at("2026-12-25T18:59:00")).toEqual([[], ["2026-12-25"]]);
  expect(at("2026-12-25T19:00:00")).toEqual([["2026-12-25"], ["2026-12-26"]]);
  expect(at("2026-12-25T20:30:00")).toEqual([[], ["2026-12-26"]]);
  expect(at("2026-12-26T11:00:00")).toEqual([[], []]); // no end time, so it is never called "on now"
  expect(jaipurDay(Date.parse("2026-12-24T19:00:00Z"))).toBe("2026-12-25");
  expect([30_000, 3 * 3600_000, 27 * 3600_000 + 60_000].map(countdown)).toEqual(["1 min", "3 h", "1 day 3 h"]);
});
