import { Hero } from "@/components/hero";
import { Programme } from "@/components/programme";
import { NowNext } from "@/components/now-next";
import { Page } from "@/components/page";
import { getProgramme } from "@/lib/programme";

export const revalidate = 60;

export default async function Home() {
  const events = await getProgramme();
  return (
    <Page>
      <Hero events={events} />
      <NowNext events={events} renderedAt={Date.now()} />
      <Programme events={events} />
    </Page>
  );
}
