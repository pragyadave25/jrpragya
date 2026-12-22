import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Picture, SaveButton } from "@/components/ui";
import { getEvent, getProgramme } from "@/lib/programme";
import { directionsUrl, formatDay, formatTime, TBC } from "@/lib/schedule";
import { TYPES, type Venue } from "@/lib/types";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProgramme()).map((event) => ({ slug: event.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  if (!event) return {};
  const description = event.credit ?? event.description?.slice(0, 150);
  return { title: event.title, description, openGraph: { title: event.title, description, images: event.image ? [event.image] : [] } };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const events = await getProgramme();
  const event = events.find((e) => e.id === slug);
  if (!event) notFound();
  const next = events[(events.indexOf(event) + 1) % events.length];
  const venues = [...new Map<string, Venue>(event.performances.flatMap((show) => (show.venue ? [[show.venue.id, show.venue] as const] : []))).values()];
  const title = event.title.replace(" :", "\u00a0:");

  return (
    <article className="event">
      <div className="band top">
        <Link className="back" href="/#programme">Back to programme</Link>
        <Picture event={event} priority />
        <div className="intro">
          <span className="kind">{TYPES[event.type]}</span>
          <h1>{title}</h1>
          {event.credit && <p className="credit">{event.credit}</p>}
          {event.note && <p className="note">{event.note}</p>}
          <dl className="facts">
            <div><dt>{event.performances.length > 1 ? "Dates" : "Date"}</dt>{event.performances.length
              ? <dd>{event.performances.map((show) => (
                  <span className="show" key={`${show.day}${show.start_time}`}>
                    {formatDay(show.day)}, {show.start_time ? formatTime(show.start_time) : "time to be confirmed"}
                    {show.end_time && ` to ${formatTime(show.end_time)}`}
                  </span>
                ))}</dd>
              : <dd className="tbc">{TBC}</dd>}</div>
            <div><dt>Venue</dt>{venues.length
              ? <dd>{venues.map((venue) => (
                  <span className="show" key={venue.id}>
                    {venue.name}<br />
                    {venue.address ?? <i className="tbc">Exact address to be confirmed</i>}
                    {directionsUrl(venue) && <><br /><a href={directionsUrl(venue)!} target="_blank" rel="noreferrer">Get directions</a></>}
                  </span>
                ))}</dd>
              : <dd className="tbc">{TBC}</dd>}</div>
            {event.duration_minutes && <div><dt>Length</dt><dd>{event.duration_minutes} minutes</dd></div>}
            {event.language && <div><dt>Language</dt><dd>{event.language}</dd></div>}
            {event.age_limit && <div><dt>Age limit</dt><dd>{event.age_limit}+</dd></div>}
          </dl>
          <div className="actions">
            <SaveButton event={event} label />
            {event.performances.length > 0 && <a className="button line" href={`/events/${event.id}/calendar.ics`} download>Add to calendar</a>}
          </div>
        </div>
      </div>
      <div className="band about"><h2>About</h2><p>{event.description ?? "More details to come."}</p></div>
      <Link className="band next" href={`/events/${next.id}`}><span>Next in the programme</span><strong>{next.title.replace(" :", "\u00a0:")}</strong></Link>
    </article>
  );
}
