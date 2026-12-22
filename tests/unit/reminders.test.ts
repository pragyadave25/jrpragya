import { beforeEach, expect, test, vi } from "vitest";

const due = {
  user_id: "u1", performance_id: 7, email: "asha@example.com", event_id: "knockers",
  title: "Knockers", day: "2026-12-26", start_time: "19:00:00", venue: null,
};
const calls: { url: string; method: string; body: string }[] = [];
let emailStatus = 200;

beforeEach(() => {
  calls.length = 0;
  emailStatus = 200;
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://db.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://site.test/");
  vi.stubEnv("SUPABASE_SECRET_KEY", "secret");
  vi.stubEnv("CRON_SECRET", "cron");
  vi.stubEnv("RESEND_API_KEY", "resend");
  vi.stubEnv("REMINDER_FROM", "Jairangam <r@site.test>");
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, method: init.method ?? "GET", body: String(init.body ?? "") });
    if (url.includes("/rpc/claim_due_reminders")) return Response.json([due]);
    if (url.includes("resend.com")) return Response.json({}, { status: emailStatus });
    return new Response(null, { status: 204 });
  });
});

const run = async (secret: string) => {
  const { POST } = await import("@/app/api/reminders/route");
  return POST(new Request("https://site.test/api/reminders", { method: "POST", headers: { authorization: `Bearer ${secret}` } }));
};

test("a wrong secret sends nothing", async () => {
  expect((await run("nope")).status).toBe(401);
  expect(calls).toHaveLength(0);
});

test("a due reminder is emailed", async () => {
  expect(await (await run("cron")).json()).toEqual({ sent: 1, failed: 0 });
  const email = JSON.parse(calls.find((c) => c.url.includes("resend.com"))!.body);
  expect(email.to).toBe("asha@example.com");
  expect(email.subject).toBe("Knockers: Saturday 26 December, 7:00 pm");
  expect(email.text).toContain("https://site.test/events/knockers");
});

test("a failed email is released for the next run", async () => {
  emailStatus = 500;
  expect((await run("cron")).status).toBe(502);
  const release = calls.find((c) => c.method === "DELETE")!;
  expect(release.url).toContain("sent_reminders");
  expect(release.url).toContain("performance_id=eq.7");
});
