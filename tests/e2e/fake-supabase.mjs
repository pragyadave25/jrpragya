// A small stand-in for the Supabase endpoints that the site calls, so browser
// tests need no account. The schedule in it is made up for the tests.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const { events } = JSON.parse(readFileSync(new URL("../../data/programme.json", import.meta.url)));
const venue = { id: "test", name: "Test Hall", address: "Test Road, Jaipur", latitude: null, longitude: null };
const programme = events.filter((event) => event.number <= 19).map((event) => ({
  ...event,
  performances: {
    knockers: [{ event_id: event.id, label: null, day: "2026-12-24", start_time: "19:00:00", end_time: "20:30:00", venue }],
    mogra: [{ event_id: event.id, label: null, day: "2026-12-25", start_time: "12:00:00", end_time: "13:15:00", venue }],
  }[event.id] ?? [],
}));
const users = new Map(); // email -> { id, password, name }
const favourites = new Map(); // user id -> Map(event id -> row)

const token = (id) => ["{}", JSON.stringify({ sub: id, exp: 4102444800 }), "x"].map((p) => Buffer.from(p).toString("base64url")).join(".");
const userOf = (req) => {
  try { return JSON.parse(Buffer.from(req.headers.authorization.split(".")[1], "base64url")).sub; } catch { return null; }
};
const publicUser = (email, u) => ({ id: u.id, email, aud: "authenticated", app_metadata: {}, user_metadata: { name: u.name }, created_at: "2026-01-01T00:00:00Z" });
const session = (email, u) => ({ access_token: token(u.id), token_type: "bearer", expires_in: 360000, expires_at: 4102444800, refresh_token: "r", user: publicUser(email, u) });

createServer(async (req, res) => {
  let text = "";
  for await (const chunk of req) text += chunk;
  const body = text ? JSON.parse(text) : null;
  const url = new URL(req.url, "http://x");
  const send = (status, value) => {
    res.writeHead(status, {
      "Content-Type": "application/json", "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] ?? "*", "Access-Control-Allow-Methods": "*",
    });
    res.end(value === undefined ? "" : JSON.stringify(value));
  };
  if (req.method === "OPTIONS") return send(200);
  if (url.pathname === "/rest/v1/events") return send(200, programme);
  if (url.pathname === "/auth/v1/signup") {
    const user = { id: crypto.randomUUID(), password: body.password, name: body.data?.name };
    users.set(body.email, user);
    return send(200, session(body.email, user));
  }
  if (url.pathname === "/auth/v1/token") {
    const user = users.get(body.email);
    if (!user || user.password !== body.password) return send(400, { code: "invalid_credentials", message: "Invalid login credentials" });
    return send(200, session(body.email, user));
  }
  if (url.pathname === "/auth/v1/logout") return send(204);
  if (url.pathname === "/rest/v1/favourites") {
    const id = userOf(req);
    if (!id) return send(401, { message: "Sign in first" });
    const mine = favourites.get(id) ?? favourites.set(id, new Map()).get(id);
    if (req.method === "GET") return send(200, [...mine.values()]);
    if (req.method === "DELETE") { mine.delete(url.searchParams.get("event_id").slice(3)); return send(204); }
    if (body.event_id === "silhouettes") return send(500, { message: "Test failure" });
    mine.set(body.event_id, { event_id: body.event_id, remind_minutes: body.remind_minutes === undefined ? 180 : body.remind_minutes });
    return send(201);
  }
  send(404, { message: "Not in the stand-in" });
}).listen(54399);
