import type { Metadata } from "next";
import { Saved } from "@/components/saved";
import { getProgramme } from "@/lib/programme";

export const revalidate = 60;
export const metadata: Metadata = { title: "Saved events" };

export default async function SavedPage() {
  return <Saved events={await getProgramme()} />;
}
