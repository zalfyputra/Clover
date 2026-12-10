"use client";

import { useSyncExternalStore } from "react";
import { SprintList } from "@/components/SprintList";
import { findCurrentSprint, localToday } from "@/lib/current-sprint";

type ProjectSprints = {
  id: string;
  name: string;
  sprints: { id: string; name: string; start_date: string; end_date: string }[];
};

const noSubscribe = () => () => {};

export function CurrentSprints({ projects }: { projects: ProjectSprints[] }) {
  // `today` is the client's local date; the server snapshot is null so hydration matches.
  const today = useSyncExternalStore(noSubscribe, localToday, () => null);

  if (!today) return <p>Loading…</p>;

  const current = projects.flatMap((p) => {
    const sprint = findCurrentSprint(p.sprints, today);
    return sprint ? [{ project: p, sprint }] : [];
  });
  const idle = projects.filter((p) => !current.some((c) => c.project.id === p.id));

  return (
    <div className="flex flex-col gap-4">
      {current.length === 0 ? (
        <p>No project has a sprint covering {today}.</p>
      ) : (
        // Stopgap until Task 6 rewrites this page: one list per current sprint, default sort.
        current.map((c) => (
          <SprintList
            key={c.sprint.id}
            sprintId={c.sprint.id}
            heading={{ project: c.project.name, sprint: c.sprint.name, start_date: c.sprint.start_date, end_date: c.sprint.end_date }}
            sort={{ field: "created", dir: "asc" }}
            showSort={false}
          />
        ))
      )}
      {idle.length > 0 && (
        <p className="text-sm text-muted-foreground">No current sprint: {idle.map((p) => p.name).join(", ")}</p>
      )}
    </div>
  );
}
