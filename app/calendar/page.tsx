import type { Metadata } from "next";
import { Calendar } from "@/components/calendar";
import { getProgramme } from "@/lib/programme";

export const revalidate = 60;
export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  return <Calendar events={await getProgramme()} />;
}
