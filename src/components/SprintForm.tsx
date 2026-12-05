"use client";

import { useState } from "react";
import { createSprint } from "@/app/actions/sprints";

export function SprintForm({ projectId }: { projectId: string }) {
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const result = await createSprint({
      project_id: projectId,
      name: String(formData.get("name") ?? ""),
      start_date: String(formData.get("start_date") ?? ""),
      end_date: String(formData.get("end_date") ?? ""),
    });
    setError(result.ok ? null : result.error);
    if (result.ok) form.reset();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        Sprint name
        <input name="name" required className="rounded border px-2 py-1" />
      </label>
      <label className="flex flex-col gap-1">
        Start date
        <input name="start_date" type="date" required className="rounded border px-2 py-1" />
      </label>
      <label className="flex flex-col gap-1">
        End date (inclusive)
        <input name="end_date" type="date" required className="rounded border px-2 py-1" />
      </label>
      {error && (
        <p role="alert" className="text-red-600">
          {error}
        </p>
      )}
      <button type="submit" className="self-start rounded border px-3 py-1">
        Create sprint
      </button>
    </form>
  );
}
