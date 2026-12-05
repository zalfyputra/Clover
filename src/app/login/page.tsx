"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    const { error } = await createBrowserClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin + "/auth/callback" },
    });
    setStatus(error ? error.message : "Check your email for a sign-in link.");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Sign in to Clover</h1>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required className="rounded border px-3 py-2" />
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Send magic link
        </button>
      </form>
      {status && <p role="status">{status}</p>}
    </main>
  );
}
