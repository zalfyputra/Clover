import { Suspense } from "react";
import { Sidebar } from "@/components/Sidebar";
import { createServerClient, getUser } from "@/lib/supabase/server";

export default function AppLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Suspense fallback={<aside className="hidden h-screen w-64 shrink-0 border-r bg-sidebar md:block" />}>
        <SidebarData />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      {modal}
    </div>
  );
}

async function SidebarData() {
  const supabase = await createServerClient();
  // RLS limits both queries to the signed-in owner's rows.
  const [user, projects, sprints] = await Promise.all([
    getUser(),
    supabase.from("projects").select("id, name").order("name"),
    supabase.from("sprints").select("id, project_id, name, start_date, end_date, tasks(count)").order("start_date"),
  ]);
  const error = projects.error?.message ?? sprints.error?.message ?? null;
  return (
    <Sidebar
      email={user?.email ?? ""}
      error={error}
      projects={(projects.data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        sprints: (sprints.data ?? [])
          .filter((s) => s.project_id === p.id)
          .map((s) => ({ id: s.id, name: s.name, taskCount: s.tasks[0]?.count ?? 0 })),
      }))}
    />
  );
}
