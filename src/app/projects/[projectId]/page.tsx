import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SprintForm } from "@/components/SprintForm";
import { createServerClient } from "@/lib/supabase/server";

export default function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-8">
      <Link href="/" className="underline">
        All projects
      </Link>
      <Suspense fallback={<p>Loading…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </main>
  );
}

async function ProjectDetail({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const supabase = await createServerClient();
  // RLS limits both queries to the signed-in owner's rows.
  const [{ data: project }, { data: sprints, error }] = await Promise.all([
    supabase.from("projects").select("id, name").eq("id", projectId).maybeSingle(),
    supabase
      .from("sprints")
      .select("id, name, start_date, end_date")
      .eq("project_id", projectId)
      .order("start_date"),
  ]);
  if (!project) notFound();

  return (
    <>
      <h1 className="text-2xl font-semibold">{project.name}</h1>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Sprints</h2>
        {error ? (
          <p role="alert" className="text-red-600">
            {error.message}
          </p>
        ) : sprints.length === 0 ? (
          <p>No sprints yet.</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {sprints.map((s) => (
              <li key={s.id}>
                {s.name}: {s.start_date} to {s.end_date}
              </li>
            ))}
          </ul>
        )}
      </section>
      <SprintForm projectId={project.id} />
    </>
  );
}
