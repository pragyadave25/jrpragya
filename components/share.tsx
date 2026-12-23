"use client";

import { useState } from "react";

/** Opens the phone's share sheet, or copies the link where there is none. */
export function ShareButton({ title }: { title: string }) {
  const [label, setLabel] = useState("Share");
  async function share() {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) return await navigator.share({ title: `${title} at Jairangam 2026`, url });
      await navigator.clipboard.writeText(url);
      setLabel("Link copied");
      setTimeout(() => setLabel("Share"), 2500);
    } catch (error) {
      if ((error as Error).name !== "AbortError") setLabel("Could not share");
    }
  }
  return <button type="button" className="button line" onClick={share}><span aria-live="polite">{label}</span></button>;
}
