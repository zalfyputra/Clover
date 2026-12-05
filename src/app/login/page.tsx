"use client";

import { useState } from "react";
import { createBrowserClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);

  async function submit(mode: "signIn" | "signUp", form: HTMLFormElement) {
    const data = new FormData(form);
    const credentials = { email: String(data.get("email")), password: String(data.get("password")) };
    const supabase = createBrowserClient();
    const { error } = mode === "signIn"
      ? await supabase.auth.signInWithPassword(credentials)
      : await supabase.auth.signUp(credentials);
    if (error) setError(error.message);
    else window.location.assign("/");
  }

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 p-8">
      <h1 className="text-2xl font-semibold">Sign in to Clover</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit("signIn", e.currentTarget);
        }}
        className="flex flex-col gap-3"
      >
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="rounded border px-3 py-2" />
        <label htmlFor="password">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={6}
          required
          className="rounded border px-3 py-2"
        />
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Sign in
        </button>
        <button
          type="button"
          onClick={(e) => void submit("signUp", e.currentTarget.form!)}
          className="rounded border px-3 py-2"
        >
          Create account
        </button>
      </form>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
    </main>
  );
}
