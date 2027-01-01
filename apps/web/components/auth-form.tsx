"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/dashboard-access";

type AuthMode = "login" | "register" | "recovery" | "update";

export function AuthForm({ initialMode = "login" }: { initialMode?: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AuthMode>(() => initialMode !== "login" ? initialMode : searchParams.get("mode") === "recovery" ? "recovery" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const authenticationConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL
    && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  );

  useEffect(() => {
    if (!authenticationConfigured) return;
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: listener } = supabase.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") setMode("update");
      });
      return () => listener.subscription.unsubscribe();
    } catch {
      // The submit handler surfaces client configuration errors without a render-phase state update.
    }
  }, [authenticationConfigured]);

  function changeMode(next: AuthMode) {
    setMode(next);
    setError("");
    setMessage("");
    setPassword("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === "recovery") {
        const { error: recoveryError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/login?mode=recovery`,
        });
        if (recoveryError) throw recoveryError;
        setMessage("If an account matches that email, a recovery link has been sent. Follow the link to choose a new password.");
      } else if (mode === "update") {
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        const { data: updateData, error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        if (!updateData.user) throw new Error("The authentication service did not confirm the password update.");
        setMessage("Your password has been updated.");
        router.push("/dashboard");
        router.refresh();
      } else if (mode === "login") {
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        if (!signInData.session || !signInData.user) throw new Error("The authentication service did not confirm a session. Please try again.");
        router.push(safeNextPath(searchParams.get("next")));
        router.refresh();
      } else {
        if (!fullName.trim()) throw new Error("Enter your full name.");
        if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(), password, options: { data: { full_name: fullName.trim() } },
        });
        if (signUpError) throw signUpError;
        if (!data.user) throw new Error("The authentication service did not confirm the registration. Please try again.");
        if (data.session) {
          router.push(safeNextPath(searchParams.get("next")));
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

  const isRecovery = mode === "recovery";
  const isUpdate = mode === "update";
  const title = isUpdate ? "Choose a new password" : isRecovery ? "Recover your account" : mode === "login" ? "Welcome back" : "Create your account";
  const description = isUpdate
    ? "Use at least 8 characters. Your existing session will be used to verify the recovery link."
    : isRecovery
      ? "Enter your account email. We will not reveal whether an account exists."
      : mode === "login"
        ? "Log in to view your reports and authorised workspace."
        : "Register as a community member to submit and track your own reports.";
  const buttonLabel = loading ? "Please wait…" : isUpdate ? "Update password" : isRecovery ? "Send recovery link" : mode === "login" ? "Log in" : "Create account";

  return <div className="auth-card glass-panel mx-auto max-w-md rounded-xl p-7 shadow-sm sm:p-9">
    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#e3f3f3] text-teal"><LockKeyhole className="h-5 w-5" /></div>
    <h2 className="mt-5 font-display text-2xl font-extrabold leading-8 tracking-tight text-navy">{title}</h2>
    <p className="mt-2 text-sm leading-6 text-slate">{description}</p>
    {!isRecovery && !isUpdate ? <div className="mt-6 grid grid-cols-2 rounded-md bg-off-white p-1" aria-label="Authentication mode">
      <button type="button" aria-pressed={mode === "login"} onClick={() => changeMode("login")} className={`inline-flex min-h-11 min-w-0 items-center justify-center rounded px-3 py-2 text-sm font-bold ${mode === "login" ? "bg-white text-navy shadow-sm" : "text-slate"}`}>Login</button>
      <button type="button" aria-pressed={mode === "register"} onClick={() => changeMode("register")} className={`inline-flex min-h-11 min-w-0 items-center justify-center rounded px-3 py-2 text-sm font-bold ${mode === "register" ? "bg-white text-navy shadow-sm" : "text-slate"}`}>Register</button>
    </div> : null}
    <form onSubmit={submit} className="mt-6 space-y-4">
      {mode === "register" ? <div><label className="label" htmlFor="fullName">Full name</label><input id="fullName" className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required /></div> : null}
      {!isUpdate ? <div><label className="label" htmlFor="email">Email address</label><input id="email" className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></div> : null}
      {!isRecovery ? <div><label className="label" htmlFor="password">{isUpdate ? "New password" : "Password"}</label><input id="password" className="field" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isUpdate || mode === "register" ? "new-password" : "current-password"} minLength={mode === "register" || isUpdate ? 8 : undefined} required /></div> : null}
      {!authenticationConfigured || error ? <div role="alert" className="break-words rounded-md border border-[#efc4bf] bg-[#fff0ee] p-3 text-sm leading-5 text-[#8e332c]">{!authenticationConfigured ? "Authentication is not configured." : error}</div> : null}
      {message ? <div role="status" className="break-words rounded-md border border-[#b9dfca] bg-[#e8f5ed] p-3 text-sm leading-5 text-[#237a4b]">{message}</div> : null}
      <button type="submit" disabled={loading} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-teal px-5 py-3 text-sm font-bold text-white hover:bg-[#066b77] disabled:opacity-60">{buttonLabel}<ArrowRight className="h-4 w-4 shrink-0" /></button>
    </form>
    <div className="mt-5 flex flex-wrap gap-3 text-xs font-bold">
      {isRecovery || isUpdate ? <button type="button" onClick={() => changeMode("login")} className="min-h-11 text-teal underline underline-offset-4">Back to login</button> : <button type="button" onClick={() => changeMode("recovery")} className="min-h-11 text-teal underline underline-offset-4">Forgot password?</button>}
    </div>
    <p className="mt-5 text-[11px] leading-5 text-slate">Authorised staff roles are assigned by a system administrator. Registration does not grant engineering or administrative access.</p>
  </div>;
}
