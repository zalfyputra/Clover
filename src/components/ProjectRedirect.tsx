"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { NewSprintDialog } from "@/components/NewSprintDialog";
import { findCurrentSprint, localToday, type Sprint } from "@/lib/current-sprint";

const noSubscribe = () => () => {};

// Sends /projects/[id] to the sprint covering the browser's local date, else the latest by start date.
export function ProjectRedirect({ project, sprints }: { project: { id: string; name: string }; sprints: Sprint[] }) {
  const router = useRouter();
  // `today` is the client's local date; the server snapshot is null so hydration matches.
  const today = useSyncExternalStore(noSubscribe, localToday, () => null);
  const target =
    today && sprints.length > 0
      ? (findCurrentSprint(sprints, today) ?? sprints.reduce((a, b) => (b.start_date > a.start_date ? b : a)))
      : null;
  const href = target && `/projects/${project.id}/sprints/${target.id}`;

  useEffect(() => {
    if (href) router.replace(href);
  }, [href, router]);

  if (sprints.length > 0) return <p className="text-muted-foreground">Opening sprint…</p>;
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-xl font-semibold">{project.name}</h1>
      <p className="text-muted-foreground">No sprints yet. Add one to start planning tasks.</p>
      <NewSprintDialog projectId={project.id} projectName={project.name} />
    </div>
  );
}
