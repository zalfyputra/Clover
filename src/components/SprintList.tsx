"use client";

import { Plus } from "lucide-react";
import { useRef } from "react";
import { SortMenu } from "@/components/SortMenu";
import { TaskGroup } from "@/components/TaskGroup";
import { Button } from "@/components/ui/button";
import { useTasksLive } from "@/lib/realtime";
import { groupTasks, sumPoints, type Sort } from "@/lib/task-list";
import { formatDate } from "@/components/TaskRow";

export type SprintHeading = { project: string; sprint: string; start_date: string; end_date: string };

export function SprintList({
  sprintId,
  heading,
  sort,
  showSort = true,
}: {
  sprintId: string;
  heading: SprintHeading;
  sort: Sort;
  showSort?: boolean;
}) {
  const tasks = useTasksLive(sprintId);
  // The To do group exposes its add row's opener so "+ Task" can open and focus it.
  const openTodoAdd = useRef<() => void>(null);

  return (
    <section aria-label={`${heading.project} / ${heading.sprint}`} className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-xl font-semibold">
            <span className="text-muted-foreground">{heading.project} / </span>
            {heading.sprint}
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatDate(heading.start_date)} – {formatDate(heading.end_date)} · <span>{sumPoints(tasks)} pts</span>
          </p>
        </div>
        {showSort && <SortMenu sort={sort} />}
        <Button size="sm" onClick={() => openTodoAdd.current?.()}>
          <Plus />
          Task
        </Button>
      </header>

      {tasks.offline && (
        <p role="status" className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          Offline: changes from other devices may not show until the connection returns.
        </p>
      )}
      {tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks in this sprint yet.</p>}

      <div className="flex flex-col gap-2">
        {groupTasks(tasks, sort).map((g) => (
          <TaskGroup
            key={g.status}
            sprintId={sprintId}
            status={g.status}
            tasks={g.tasks}
            openAddRef={g.status === "todo" ? openTodoAdd : undefined}
          />
        ))}
      </div>
    </section>
  );
}
