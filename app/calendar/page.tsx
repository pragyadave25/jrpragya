import type { Metadata } from "next";
import { Calendar } from "@/components/calendar";
import { Page } from "@/components/page";
import { getProgramme } from "@/lib/programme";

export const revalidate = 60;
export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  return <Page><Calendar events={await getProgramme()} renderedAt={Date.now()} /></Page>;
}
