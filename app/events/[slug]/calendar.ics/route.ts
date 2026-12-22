import { siteUrl } from "@/lib/config";
import { getEvent } from "@/lib/programme";
import { calendarFile } from "@/lib/schedule";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  if (!event || event.performances.length === 0) return new Response("Not found", { status: 404 });
  return new Response(calendarFile(event, siteUrl), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${event.id}.ics"`,
    },
  });
}
