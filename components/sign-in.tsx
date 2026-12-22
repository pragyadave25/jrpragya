"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { demoAccount, supabaseConfig } from "@/lib/config";
import { safePath } from "@/lib/safe-path";
import { getSupabase, useAccount } from "./account";

type Mode = "up" | "in" | "forgot" | "reset";
const TEXT: Record<Mode, { title: string; button: string }> = {
  up: { title: "Sign up", button: "Create account" },
  in: { title: "Sign in", button: "Sign in" },
  forgot: { title: "Reset your password", button: "Email me a link" },
  reset: { title: "Choose a new password", button: "Save password" },
};

export function SignIn() {
  const { ready, user, startDemo, signOut } = useAccount();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("up");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const { data } = getSupabase()?.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setMode("reset");
    }) ?? {};
    // An expired email link comes back with the reason in the address.
    if (location.hash.includes("error_description=")) {
      setError(new URLSearchParams(location.hash.slice(1)).get("error_description") ?? "");
    }
    return () => data?.subscription.unsubscribe();
  }, []);

  const go = (next: Mode) => { setMode(next); setError(""); setNotice(""); };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "");
    const email = get("email").trim();
    const password = get("password");
    const next = safePath(new URLSearchParams(location.search).get("next"));
    const auth = getSupabase()!.auth;
    setBusy(true);
    setError("");
    try {
      if (mode === "up") {
        const { data, error } = await auth.signUp({
          email, password, options: { data: { name: get("name").trim() }, emailRedirectTo: `${location.origin}${next}` },
        });
        if (error) throw error;
        if (data.session) router.push(next);
        else setNotice(`Check ${email} for a link to finish signing up. If you already have an account, sign in instead.`);
      } else if (mode === "in") {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
      } else if (mode === "forgot") {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/account` });
        if (error) throw error;
        setNotice(`If ${email} has an account, a reset link is on its way.`);
      } else {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        router.push("/saved");
      }
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!supabaseConfig && !demoAccount) {
    return <div className="band"><h1>Sign up</h1><p>Sign-up isn&apos;t open yet. You can browse the programme and calendar in the meantime.</p></div>;
  }
  if (!ready) return <div className="band"><h1>Account</h1><p>Loading…</p></div>;
  if (user && mode !== "reset") {
    return (
      <div className="band">
        <h1>Account</h1>
        {demoAccount
          ? <p>You are using a demo account. Your saved events stay in this browser, and no emails are sent.</p>
          : <p>Signed in{user.name ? ` as ${user.name}` : ""} with {user.email}.</p>}
        <button type="button" className="button" onClick={signOut}>{demoAccount ? "Leave the demo and clear it" : "Sign out"}</button>
      </div>
    );
  }

  if (demoAccount) {
    return (
      <div className="band">
        <h1>Try a demo account</h1>
        <p>Real sign-up isn&apos;t open yet. The demo lets you save events and set reminders to see how it works.
          Nothing leaves this browser, and no emails are sent.</p>
        <button type="button" className="button" onClick={() => {
          startDemo();
          router.push(safePath(new URLSearchParams(location.search).get("next")));
        }}>Use the demo account</button>
      </div>
    );
  }

  const text = TEXT[mode];
  return (
    <div className="band sign-in">
      <h1>{text.title}</h1>
      {mode === "up" && <p>Save events and get an email 3 hours before each one. You can change or stop reminders at any time.</p>}
      <form onSubmit={submit} key={mode}>
        {mode === "up" && <label>Name<input id="name" name="name" autoComplete="name" required /></label>}
        {mode !== "reset" && <label>Email<input id="email" name="email" type="email" autoComplete="email" required /></label>}
        {mode !== "forgot" && (
          <label>Password{mode !== "in" && <small>At least 8 characters</small>}
            <input id="password" name="password" type="password" required minLength={mode === "in" ? undefined : 8}
              autoComplete={mode === "in" ? "current-password" : "new-password"} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        <button className="button" disabled={busy}>{busy ? "One moment…" : text.button}</button>
      </form>
      <p>
        {mode !== "up" && <button type="button" className="plain" onClick={() => go("up")}>Create an account</button>}
        {mode !== "in" && <button type="button" className="plain" onClick={() => go("in")}>I have an account</button>}
        {mode === "in" && <button type="button" className="plain" onClick={() => go("forgot")}>Forgot password</button>}
      </p>
    </div>
  );
}
