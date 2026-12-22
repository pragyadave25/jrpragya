import { Hero } from "@/components/hero";
import { Programme } from "@/components/programme";
import { getProgramme } from "@/lib/programme";

export const revalidate = 60;

export default async function Home() {
  const events = await getProgramme();
  return <><Hero events={events} /><Programme events={events} /></>;
}
