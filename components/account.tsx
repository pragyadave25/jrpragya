"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { MotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { demoAccount, supabaseConfig } from "@/lib/config";

export type Remind = 60 | 180 | 1440 | null;
const PENDING = "jairangam-save-after-sign-in";
const DEMO = "jairangam-demo-account";

export type User = { id: string; name: string; email: string };

let client: SupabaseClient | null = null;
export function getSupabase() {
  if (!client && supabaseConfig && !demoAccount) client = createClient(supabaseConfig.url, supabaseConfig.key);
  return client;
}

type Account = {
  ready: boolean;
  user: User | null;
  saved: Map<string, Remind>;
  toggle: (eventId: string) => void;
  setReminder: (eventId: string, remind: Remind) => void;
  startDemo: () => void;
  signOut: () => void;
};
const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("useAccount needs AccountProvider");
  return account;
}

// Private browsing can block storage. Losing the pending save is fine there.
const pending = {
  set(id: string) { try { localStorage.setItem(PENDING, id); } catch {} },
  take() {
    try {
      const id = localStorage.getItem(PENDING);
      localStorage.removeItem(PENDING);
      return id;
    } catch { return null; }
  },
};

/** The demo account's saved events, or null when it is not in use. */
const demo = {
  load(): [string, Remind][] | null {
    try { return JSON.parse(localStorage.getItem(DEMO) ?? "null"); } catch { return null; }
  },
  store(saved: Map<string, Remind> | null) {
    try {
      if (saved) localStorage.setItem(DEMO, JSON.stringify([...saved]));
      else localStorage.removeItem(DEMO);
    } catch {}
  },
};
const DEMO_USER: User = { id: "demo", name: "Demo visitor", email: "" };

export function AccountProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(!supabaseConfig && !demoAccount);
  const [user, setUser] = useState<User | null>(null);
  const [saved, setSaved] = useState<Map<string, Remind>>(new Map());
  const [message, setMessage] = useState("");
  const userId = user?.id;

  useEffect(() => {
    if (demoAccount) {
      const stored = demo.load();
      if (stored) {
        setUser(DEMO_USER);
        setSaved(new Map(stored));
      }
      setReady(true);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_, session) => {
      const account = session?.user;
      setUser(account ? { id: account.id, name: account.user_metadata.name ?? "", email: account.email ?? "" } : null);
      if (!session) {
        setSaved(new Map());
        setReady(true);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase || !userId) return;
    let current = true;
    setReady(false);
    (async () => {
      const waiting = pending.take();
      if (waiting) {
        await supabase.from("favourites")
          .upsert({ user_id: userId, event_id: waiting }, { onConflict: "user_id,event_id", ignoreDuplicates: true });
      }
      const { data, error } = await supabase.from("favourites").select("event_id, remind_minutes");
      if (!current) return;
      if (error) setMessage("Your saved events could not be loaded. Reload the page to try again.");
      else setSaved(new Map(data.map((row) => [row.event_id, row.remind_minutes as Remind])));
      setReady(true);
    })();
    return () => { current = false; };
  }, [userId]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  // Shows the change at once and takes it back if the server refuses it.
  const change = useCallback((eventId: string, next: Remind | undefined) => {
    if (demoAccount) {
      const copy = new Map(saved);
      if (next === undefined) copy.delete(eventId);
      else copy.set(eventId, next);
      setSaved(copy);
      demo.store(copy);
      return;
    }
    const put = (value: Remind | undefined) => setSaved((all) => {
      const copy = new Map(all);
      if (value === undefined) copy.delete(eventId);
      else copy.set(eventId, value);
      return copy;
    });
    const before = saved.get(eventId);
    put(next);
    const table = getSupabase()!.from("favourites");
    const request = next === undefined
      ? table.delete().eq("event_id", eventId)
      : table.upsert({ user_id: userId, event_id: eventId, remind_minutes: next }, { onConflict: "user_id,event_id" });
    request.then(({ error }) => {
      if (error) {
        put(before);
        setMessage("That change was not saved. Try again.");
      }
    });
  }, [saved, userId]);

  const value = useMemo<Account>(() => ({
    ready, user, saved,
    toggle(eventId) {
      if (!user) {
        if (supabaseConfig || demoAccount) pending.set(eventId);
        router.push(`/account?next=${encodeURIComponent(location.pathname)}`);
        return;
      }
      if (!ready) return;
      const wasSaved = saved.has(eventId);
      change(eventId, wasSaved ? undefined : 180);
      setMessage(wasSaved ? "Removed from your saved events." : demoAccount
        ? "Saved in this browser. The demo account sends no emails."
        : "Saved. We'll email you 3 hours before it starts.");
    },
    setReminder: change,
    startDemo() {
      const waiting = pending.take();
      const start = new Map<string, Remind>(waiting ? [[waiting, 180]] : []);
      demo.store(start);
      setSaved(start);
      setUser(DEMO_USER);
    },
    signOut() {
      if (demoAccount) {
        demo.store(null);
        setSaved(new Map());
        setUser(null);
      } else {
        getSupabase()?.auth.signOut({ scope: "local" });
      }
    },
  }), [ready, user, saved, change, router]);

  return (
    <AccountContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      <p className={message ? "toast show" : "toast"} role="status">{message}</p>
    </AccountContext.Provider>
  );
}
