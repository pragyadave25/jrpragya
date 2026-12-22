import type { FestivalEvent, Performance, Venue } from "./types";

export const TBC = "To be confirmed";

/** "Friday 25 December". Dates are plain days, so they are read as UTC. */
export function formatDay(day: string, style: "long" | "short" = "long") {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: style, day: "numeric", month: style, timeZone: "UTC",
  }).formatToParts(new Date(`${day}T00:00:00Z`));
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("weekday")} ${get("day")} ${get("month")}`;
}

/** "7:00 pm" */
export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function whenLine(event: FestivalEvent) {
  const first = event.performances[0];
  if (!first) return "Date to be confirmed";
  const more = event.performances.length - 1;
  return [
    formatDay(first.day, "short"),
    first.start_time ? formatTime(first.start_time) : "time to be confirmed",
    more > 0 ? `and ${more} more` : "",
  ].filter(Boolean).join(", ");
}

/** Directions from wherever the visitor is, or null while there is no exact place. */
export function directionsUrl(venue: Venue) {
  const destination = venue.latitude !== null && venue.longitude !== null
    ? `${venue.latitude},${venue.longitude}` : venue.address;
  return destination && `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/** "24 to 27 December 2026", from the first and last showing. */
export function festivalDates(events: FestivalEvent[]) {
  const days = events.flatMap((event) => event.performances.map((show) => show.day)).sort();
  if (days.length === 0) return null;
  const format = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
  const [first, last] = [days[0], days[days.length - 1]];
  const end = format(last, { day: "numeric", month: "long", year: "numeric" });
  if (first === last) return end;
  return `${format(first, first.slice(0, 7) === last.slice(0, 7) ? { day: "numeric" } : { day: "numeric", month: "long" })} to ${end}`;
}

export function groupByDay(events: FestivalEvent[]) {
  const days = new Map<string, { event: FestivalEvent; show: Performance }[]>();
  for (const event of events) {
    for (const show of event.performances) {
      days.set(show.day, [...(days.get(show.day) ?? []), { event, show }]);
    }
  }
  return [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, shows]) => ({
      day,
      shows: shows.sort((a, b) => (a.show.start_time ?? "99").localeCompare(b.show.start_time ?? "99")),
    }));
}

/* Calendar files */

const escapeText = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

// Calendar lines may hold at most 75 bytes; longer ones continue after a space.
const bytes = (s: string) => new TextEncoder().encode(s).length;
function fold(line: string) {
  const out: string[] = [];
  let current = "";
  for (const char of line) {
    if (bytes(current + char) > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
    }
    current += char;
  }
  return [...out, current].join("\r\n ");
}

const utcStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, "");
export const jaipurTime = (day: string, time: string) => new Date(`${day}T${time.slice(0, 5)}:00+05:30`);

export function calendarFile(event: FestivalEvent, siteUrl: string, now = new Date()) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jairangam//Programme//EN", "METHOD:PUBLISH"];
  event.performances.forEach((show, i) => {
    lines.push("BEGIN:VEVENT", `UID:${event.id}-${show.day}-${i}@jairangam`, `DTSTAMP:${utcStamp(now)}`);
    if (show.start_time) {
      lines.push(`DTSTART:${utcStamp(jaipurTime(show.day, show.start_time))}`);
      if (show.end_time) {
        const end = jaipurTime(show.day, show.end_time);
        // A show that ends after midnight ends on the next day.
        if (show.end_time <= show.start_time) end.setUTCDate(end.getUTCDate() + 1);
        lines.push(`DTEND:${utcStamp(end)}`);
      }
    } else {
      lines.push(`DTSTART;VALUE=DATE:${show.day.replaceAll("-", "")}`);
    }
    const venue = show.venue && [show.venue.name, show.venue.address].filter(Boolean).join(", ");
    lines.push(
      `SUMMARY:${escapeText(`${show.label ?? event.title} (Jairangam)`)}`,
      `DESCRIPTION:${escapeText([
        event.credit, show.start_time ? "" : "Time to be confirmed.", `${siteUrl}/events/${event.id}`,
      ].filter(Boolean).join("\n"))}`,
    );
    if (venue) lines.push(`LOCATION:${escapeText(venue)}`);
    if (show.start_time) {
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT3H", `DESCRIPTION:${escapeText(event.title)}`, "END:VALARM");
    }
    lines.push("END:VEVENT");
  });
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
