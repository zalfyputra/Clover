"use client";

import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { useTasksLive } from "@/lib/realtime";

export type BoardSprint = { id: string; name: string; start_date: string; end_date: string };

// One sprint as a checklist; tasks stay live through Realtime.
export function SprintBoard({ sprint, projectName }: { sprint: BoardSprint; projectName: string }) {
  const tasks = useTasksLive(sprint.id);

  return (
    <section className="flex min-w-0 flex-col gap-3 rounded border p-4">
      <header>
        <h2 className="text-lg font-semibold break-words">{projectName}</h2>
        <p className="break-words text-sm text-muted">
          {sprint.name}: {sprint.start_date} to {sprint.end_date}
        </p>
      </header>
      {tasks.offline && (
        <p role="status" className="rounded border border-amber-700 bg-amber-950 px-3 py-2 text-sm text-amber-200">
          Offline: live updates paused. Changes may be out of date.
        </p>
      )}
      {tasks.length === 0 ? (
        <p className="text-muted">No tasks in this sprint.</p>
      ) : (
        <ul className="flex flex-col gap-2 break-words">
          {tasks.map((t) => (
            <li key={t.id}>
              <TaskCard task={t} />
            </li>
          ))}
        </ul>
      )}
      <details>
        <summary className="cursor-pointer text-accent">Add task</summary>
        <div className="pt-2">
          <TaskForm sprintId={sprint.id} />
        </div>
      </details>
    </section>
  );
}
