import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { siteUrl, supabaseConfig } from "@/lib/config";
import { reminderEmail, type DueReminder } from "@/lib/reminder-email";

// Called every few minutes by the job in supabase/schedule-reminders.sql.
export async function POST(request: Request) {
  const { CRON_SECRET, SUPABASE_SECRET_KEY, RESEND_API_KEY, REMINDER_FROM } = process.env;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${CRON_SECRET}`);
  if (!CRON_SECRET || given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    return Response.json({ error: "Not allowed" }, { status: 401 });
  }
  if (!supabaseConfig || !SUPABASE_SECRET_KEY || !RESEND_API_KEY || !REMINDER_FROM) {
    return Response.json({ error: "Reminders are not set up" }, { status: 503 });
  }

  const supabase = createClient(supabaseConfig.url, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.rpc("claim_due_reminders");
  if (error) return Response.json({ error: error.message }, { status: 500 });

  let sent = 0;
  let failed = 0;
  // One at a time, to stay within the email service's rate limit.
  for (const due of data as DueReminder[]) {
    const ok = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `${due.user_id}-${due.performance_id}`,
      },
      body: JSON.stringify({ from: REMINDER_FROM, ...reminderEmail(due, siteUrl) }),
    }).then((r) => r.ok, () => false);
    if (ok) {
      sent++;
    } else {
      failed++;
      // Release it so that the next run tries again.
      await supabase.from("sent_reminders").delete()
        .match({ user_id: due.user_id, performance_id: due.performance_id });
    }
  }
  return Response.json({ sent, failed }, { status: failed ? 502 : 200 });
}
