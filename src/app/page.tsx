import Link from "next/link";
import { Suspense } from "react";
import { ProjectList } from "@/components/ProjectList";
import { createServerClient } from "@/lib/supabase/server";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-8">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Projects</h1>
        <Link href="/current">Current sprints</Link>
      </header>
      <Suspense fallback={<p>Loading…</p>}>
        <Projects />
      </Suspense>
    </main>
  );
}

async function Projects() {
  const supabase = await createServerClient();
  // RLS limits this to the signed-in owner's projects.
  const { data, error } = await supabase.from("projects").select("id, name").order("name");
  if (error) {
    return (
      <p role="alert" className="text-red-600">
        {error.message}
      </p>
    );
  }
  return <ProjectList projects={data} />;
}
