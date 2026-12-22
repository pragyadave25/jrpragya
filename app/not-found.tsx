import Link from "next/link";

export default function NotFound() {
  return (
    <div className="band"><h1>Page not found</h1><p>That event or page is not in the programme.</p>
      <Link className="button" href="/">See the programme</Link></div>
  );
}
