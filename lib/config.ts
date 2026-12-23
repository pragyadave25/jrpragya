const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** The festival's own pages, as linked from jairangam.org. */
export const passesUrl = "https://www.skillboxes.com/events/jairangam-sbqvwkck";
export const festivalLinks = [
  ["Festival website", "https://jairangam.org/"],
  ["2026 brochure (PDF)", "https://jairangam.org/wp-content/uploads/2026/12/Jairangam-2026-Digital-Brochure.pdf"],
  ["Contact", "https://jairangam.org/contact-us/"],
  ["Instagram", "https://www.instagram.com/jairangam/"],
  ["Facebook", "https://www.facebook.com/JairangamOfficial/"],
  ["YouTube", "https://www.youtube.com/channel/UClylYYeaVUUTsZBFIwztYDg"],
] as const;

/** Null until Supabase is connected; sign-up stays closed until then. */
export const supabaseConfig = url && key ? { url, key } : null;

/**
 * While this is on, visitors get a demo account that lives in their own browser
 * in place of real sign-up. Turn it off once sign-up emails can be sent.
 */
export const demoAccount = process.env.NEXT_PUBLIC_DEMO_ACCOUNT === "true";

// Vercel supplies its own address, so NEXT_PUBLIC_SITE_URL is only needed elsewhere.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "http://localhost:3000"))
  .replace(/\/$/, "");
