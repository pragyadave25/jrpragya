-- Run once in the Supabase SQL editor after the site is live.
-- Replace the two values in capitals first. Runs every five minutes.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select vault.create_secret('YOUR-CRON-SECRET', 'reminder_secret');

select cron.schedule('send-reminders', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://YOUR-SITE.vercel.app/api/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer ' ||
      (select decrypted_secret from vault.decrypted_secrets where name = 'reminder_secret')),
    timeout_milliseconds := 30000
  );
$$);
