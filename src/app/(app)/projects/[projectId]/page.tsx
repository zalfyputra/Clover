import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProjectRedirect } from "@/components/ProjectRedirect";
import { createServerClient } from "@/lib/supabase/server";

export default function ProjectPage({ params }: PageProps<"/projects/[projectId]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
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
    supabase.from("sprints").select("id, start_date, end_date").eq("project_id", projectId),
  ]);
  if (!project) notFound();
  if (error) {
    return (
      <p role="alert" className="text-red-400">
        {error.message}
      </p>
    );
  }
  return <ProjectRedirect project={project} sprints={sprints} />;
}
