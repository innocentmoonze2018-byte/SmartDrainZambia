"use client";

import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
        router.push(searchParams.get("next") || "/dashboard");
        router.refresh();
      } else {
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        const { data, error: signUpError } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
        if (signUpError) throw signUpError;
        if (data.session) {
          router.push(searchParams.get("next") || "/dashboard");
          router.refresh();
        } else {
          setMessage("Check your email to confirm your account, then log in.");
        }
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Authentication is unavailable.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-panel mx-auto max-w-md rounded-xl p-7 shadow-sm sm:p-9">
      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#e3f3f3] text-teal"><LockKeyhole className="h-5 w-5" /></div>
      <h2 className="mt-5 font-display text-2xl font-extrabold leading-8 tracking-tight text-navy">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
      <p className="mt-2 text-sm leading-6 text-slate">{mode === "login" ? "Log in to view your reports and authorised workspace." : "Register as a community member to submit and track your own reports."}</p>
      <div className="mt-6 grid grid-cols-2 rounded-md bg-off-white p-1" aria-label="Authentication mode">
        <button type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setError(""); setMessage(""); }} className={`min-w-0 rounded px-3 py-2 text-sm font-bold ${mode === "login" ? "bg-white text-navy shadow-sm" : "text-slate"}`}>Login</button>
        <button type="button" aria-pressed={mode === "register"} onClick={() => { setMode("register"); setError(""); setMessage(""); }} className={`min-w-0 rounded px-3 py-2 text-sm font-bold ${mode === "register" ? "bg-white text-navy shadow-sm" : "text-slate"}`}>Register</button>
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "register" ? <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required /></div> : null}
        <div><label className="label" htmlFor="email">Email address</label><input id="email" className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "register" ? 8 : undefined} required /></div>
        {error ? <div role="alert" className="break-words rounded-md border border-[#efc4bf] bg-[#fff0ee] p-3 text-sm leading-5 text-[#8e332c]">{error}</div> : null}
        {message ? <div className="break-words rounded-md border border-[#b9dfca] bg-[#e8f5ed] p-3 text-sm leading-5 text-[#237a4b]">{message}</div> : null}
        <button type="submit" disabled={loading} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-teal px-5 py-3 text-sm font-bold text-white hover:bg-[#066b77] disabled:opacity-60">{loading ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}<ArrowRight className="h-4 w-4 shrink-0" /></button>
      </form>
      <p className="mt-5 text-[11px] leading-5 text-slate">Authorised staff roles are assigned by a system administrator. Registration does not grant engineering or administrative access.</p>
    </div>
  );
}
