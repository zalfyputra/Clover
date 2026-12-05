import Link from "next/link";
import { Suspense } from "react";
import { CurrentSprints } from "@/components/CurrentSprints";
import { createServerClient } from "@/lib/supabase/server";

export default function CurrentPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Current sprints</h1>
        <Link href="/">All projects</Link>
      </header>
      <Suspense fallback={<p>Loading…</p>}>
        <Current />
      </Suspense>
    </main>
  );
}

async function Current() {
  const supabase = await createServerClient();
  // RLS limits both queries to the signed-in owner's rows; the client picks each project's current sprint.
  const [projects, sprints] = await Promise.all([
    supabase.from("projects").select("id, name").order("name"),
    supabase.from("sprints").select("id, project_id, name, start_date, end_date, carried_over_at").order("start_date"),
  ]);
  if (projects.error || sprints.error) {
    return (
      <p role="alert" className="text-red-400">
        {(projects.error ?? sprints.error)?.message}
      </p>
    );
  }
  return (
    <CurrentSprints
      projects={projects.data.map((p) => ({ ...p, sprints: sprints.data.filter((s) => s.project_id === p.id) }))}
    />
  );
}
