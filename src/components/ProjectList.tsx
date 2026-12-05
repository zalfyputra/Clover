"use client";

import Link from "next/link";
import { useState } from "react";
import { createProject } from "@/app/actions/projects";

export function ProjectList({ projects }: { projects: { id: string; name: string }[] }) {
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const result = await createProject({ name: String(new FormData(form).get("name") ?? "") });
    setError(result.ok ? null : result.error);
    if (result.ok) form.reset();
  }

  return (
    <section className="flex flex-col gap-4">
      {projects.length === 0 ? (
        <p>No projects yet.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="underline">
                {p.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          New project
          <input name="name" required className="rounded border px-2 py-1" />
        </label>
        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}
        <button type="submit" className="self-start rounded border px-3 py-1">
          Create project
        </button>
      </form>
    </section>
  );
}
