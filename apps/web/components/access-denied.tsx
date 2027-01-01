import Link from "next/link";
import { ShieldX } from "lucide-react";

export function AccessDenied() {
  return <div className="mx-auto max-w-xl rounded-xl border border-light-grey bg-white p-8 text-center shadow-sm"><ShieldX className="mx-auto h-8 w-8 text-teal" /><h1 className="mt-4 font-display text-2xl font-extrabold text-navy">Authorised access required</h1><p className="mt-3 text-sm leading-6 text-slate">Your account does not have permission for this workspace module. Contact a system or organisation administrator if you believe this is an error.</p><Link href="/dashboard" className="mt-6 inline-flex min-h-11 items-center rounded-md bg-teal px-5 py-3 text-sm font-bold text-white">Return to overview</Link></div>;
}
