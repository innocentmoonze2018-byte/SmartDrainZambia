"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    setLoading(true);
    setError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      router.push("/login");
      router.refresh();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not log out.");
    } finally {
      setLoading(false);
    }
  }

  return <div className="mt-3"><button type="button" onClick={() => void signOut()} disabled={loading} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-white/20 px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-60"><LogOut className="h-4 w-4" />{loading ? "Logging out…" : "Log out"}</button>{error ? <p role="alert" className="mt-2 break-words text-[11px] leading-4 text-[#ffd2cc]">{error}</p> : null}</div>;
}
