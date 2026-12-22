# Jairangam 2026

The festival microsite: animated programme, calendar, sign-up, saved events, email reminders and directions. Built with Next.js, with Supabase for accounts and the schedule. Photos live in `public/images`.

## Run it

    npm install
    npm run dev      # http://localhost:3000

This reads `data/programme.json` and keeps sign-up closed. To use a Supabase project while developing, copy `.env.example` to `.env.local` and fill in the first two values.

## Put it online

1. **Supabase.** The `jairangam` project (Mumbai) is set up and loaded. Its public address and key are in `.env.production`. For a new project, run the files in `supabase/migrations` in order and then `supabase/seed.sql` in its SQL editor, and change those two values.
2. **Vercel.** Import the repository and deploy. No settings are needed until you turn on reminder emails.
3. **Supabase sign-in links.** Under Authentication, URL Configuration, set the Site URL to the Vercel address and add `https://YOUR-SITE.vercel.app/**` to the redirect URLs.
4. **Sign-up emails.** Supabase's built-in email is only for testing. Before opening sign-up to the public, add your own email service under Authentication, SMTP.
5. **Reminder emails.** Create a [Resend](https://resend.com) account, verify a sending domain, fill in the last four settings in Vercel and redeploy. Then edit and run `supabase/schedule-reminders.sql` once.

## The demo account

Sign-up needs an email service, so for now `.env.production` sets `NEXT_PUBLIC_DEMO_ACCOUNT=true`. Visitors get a demo account that keeps saved events in their own browser and sends nothing. Once steps 3 and 4 are done, change it to `false` and deploy to open real sign-up.

## Update the schedule

Use the Supabase Table Editor. The site picks up changes within about a minute.

- `venues`: add each venue with its address. Add latitude and longitude if you want directions to an exact entrance.
- `performances`: one row per showing, with the event, day, start time and venue. Times are Jaipur time. Leave a time or venue empty to show "To be confirmed".
- `events`: titles, credits, descriptions and photo paths.

After launch, edit in Supabase and not in `data/programme.json`. Running `seed.sql` again overwrites the text in `events`.

## Test it

    npm test             # rules, calendar files and reminder sending
    npm run test:db      # database access rules, needs Postgres 15 or later installed
    npm run test:e2e     # the site in a browser, against a stand-in for Supabase

Run `npx playwright install chromium` once first, or set `CHROME_PATH`.
