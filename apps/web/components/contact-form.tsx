"use client";

import { FormEvent, useState } from "react";
import { Mail, Send } from "lucide-react";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const subject = encodeURIComponent(`SmartDrain enquiry from ${name || "website visitor"}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name}\nEmail: ${email}`);
    window.location.href = `mailto:hello@smartdrain.zm?subject=${subject}&body=${body}`;
  }

  return (
    <form onSubmit={submit} className="contact-card glass-panel rounded-xl p-6 shadow-sm sm:p-8">
      <div className="flex min-w-0 items-start gap-3"><Mail className="mt-0.5 h-5 w-5 shrink-0 text-teal" /><h2 className="min-w-0 break-words font-display text-xl font-extrabold leading-7 text-navy">Start a conversation</h2></div>
      <p className="mt-3 text-sm leading-6 text-slate">This form opens your email application. It does not transmit or store a message through SmartDrain.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="contact-name">Name</label><input id="contact-name" className="field" value={name} onChange={(event) => setName(event.target.value)} required /></div>
        <div><label className="label" htmlFor="contact-email">Email</label><input id="contact-email" className="field" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="contact-message">How can we help?</label><textarea id="contact-message" className="field min-h-32" value={message} onChange={(event) => setMessage(event.target.value)} required /></div>
      </div>
      <button type="submit" className="mt-6 inline-flex min-h-11 max-w-full items-center gap-2 rounded-md bg-teal px-5 py-3 text-left text-sm font-bold text-white hover:bg-[#066b77]">Open email draft <Send className="h-4 w-4 shrink-0" /></button>
    </form>
  );
}
