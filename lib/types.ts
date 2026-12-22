export const TYPES = {
  theatre: "Theatre",
  concert: "Concert",
  dance: "Dance",
  exhibition: "Exhibition",
  workshop: "Workshop",
  talk: "Talk",
  walk: "Walk",
} as const;
export type EventType = keyof typeof TYPES;

export type Venue = {
  id: string;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type Performance = {
  event_id: string;
  label: string | null;
  day: string; // 2026-12-25
  start_time: string | null; // 19:00 or 19:00:00, Jaipur time
  end_time: string | null;
  venue: Venue | null;
};

export type FestivalEvent = {
  id: string;
  number: number;
  title: string;
  type: EventType;
  credit: string | null;
  description: string | null;
  image: string | null;
  image_alt: string | null;
  small_image: boolean;
  note: string | null;
  duration_minutes: number | null;
  language: string | null;
  age_limit: number | null;
  performances: Performance[];
};
