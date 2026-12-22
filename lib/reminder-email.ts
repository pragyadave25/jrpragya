import { formatDay, formatTime } from "./schedule";

export type DueReminder = {
  user_id: string;
  performance_id: number;
  email: string;
  event_id: string;
  title: string;
  day: string;
  start_time: string;
  venue: string | null;
};

export function reminderEmail(due: DueReminder, siteUrl: string) {
  return {
    to: due.email,
    subject: `${due.title}: ${formatDay(due.day)}, ${formatTime(due.start_time)}`,
    text: [
      `${due.title} starts at ${formatTime(due.start_time)} on ${formatDay(due.day)}.`,
      due.venue ? `Venue: ${due.venue}` : "Venue: to be confirmed",
      "",
      `Details and directions: ${siteUrl}/events/${due.event_id}`,
      `Change or stop reminders: ${siteUrl}/saved`,
    ].join("\n"),
  };
}
