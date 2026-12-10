import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SprintList } from "@/components/SprintList";
import { createServerClient } from "@/lib/supabase/server";
import { parseSort } from "@/lib/task-list";

export default function SprintPage(props: PageProps<"/projects/[projectId]/sprints/[sprintId]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 md:p-8">
      <Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>
        <SprintDetail {...props} />
      </Suspense>
    </main>
  );
}

async function SprintDetail({ params, searchParams }: PageProps<"/projects/[projectId]/sprints/[sprintId]">) {
  const [{ projectId, sprintId }, query] = await Promise.all([params, searchParams]);
  const supabase = await createServerClient();
  // RLS limits both queries to the signed-in owner's rows; the project_id filter rejects a mismatched URL.
  const [{ data: project }, { data: sprint }] = await Promise.all([
    supabase.from("projects").select("name").eq("id", projectId).maybeSingle(),
    supabase
      .from("sprints")
      .select("id, name, start_date, end_date")
      .eq("id", sprintId)
      .eq("project_id", projectId)
      .maybeSingle(),
  ]);
  if (!project || !sprint) notFound();

  return (
    <SprintList
      sprintId={sprint.id}
      heading={{
        project: project.name,
        sprint: sprint.name,
        start_date: sprint.start_date,
        end_date: sprint.end_date,
      }}
      sort={parseSort(query)}
    />
  );
}
