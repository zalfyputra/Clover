"use client";

import { useState, useSyncExternalStore } from "react";
import { SprintBoard, SprintDnd, type BoardSprint } from "@/components/SprintBoard";
import { SprintSwitcher } from "@/components/SprintSwitcher";
import { findCurrentSprint, localToday } from "@/lib/current-sprint";

type ProjectSprints = { id: string; name: string; sprints: BoardSprint[] };

const noSubscribe = () => () => {};

export function CurrentSprints({ projects }: { projects: ProjectSprints[] }) {
  // `today` is the client's local date; the server snapshot is null so hydration matches.
  const today = useSyncExternalStore(noSubscribe, localToday, () => null);
  const [selected, setSelected] = useState<string | null>(null);

  if (!today) return <p>Loading…</p>;

  const current = projects.flatMap((p) => {
    const sprint = findCurrentSprint(p.sprints, today);
    return sprint ? [{ project: p, sprint }] : [];
  });
  const idle = projects.filter((p) => !current.some((c) => c.project.id === p.id));
  const sprintNames = Object.fromEntries(projects.flatMap((p) => p.sprints.map((s) => [s.id, s.name])));
  const shown = current.some((c) => c.sprint.id === selected) ? selected : current[0]?.sprint.id;

  return (
    <div className="flex flex-col gap-4">
      {current.length === 0 ? (
        <p>No project has a sprint covering {today}.</p>
      ) : (
        <>
          <SprintSwitcher
            options={current.map((c) => ({ id: c.sprint.id, label: `${c.project.name}: ${c.sprint.name}` }))}
            value={shown ?? ""}
            onChange={setSelected}
          />
          {/* Mobile shows only the switched-to sprint; desktop shows every current sprint. */}
          <SprintDnd>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {current.map((c) => (
                <div key={c.sprint.id} className={c.sprint.id === shown ? "min-w-0" : "hidden min-w-0 md:block"}>
                  <SprintBoard sprint={c.sprint} projectName={c.project.name} sprintNames={sprintNames} />
                </div>
              ))}
            </div>
          </SprintDnd>
        </>
      )}
      {idle.length > 0 && (
        <p className="text-sm text-muted">No current sprint: {idle.map((p) => p.name).join(", ")}</p>
      )}
    </div>
  );
}
