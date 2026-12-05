"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { createContext, useContext, useId, useState } from "react";
import { moveTask } from "@/app/actions/tasks";
import { CarryOverButton } from "@/components/CarryOverButton";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { useTasksLive } from "@/lib/realtime";

export type BoardSprint = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  carried_over_at: string | null;
};

// Task id -> sprint id for moves made here. The source board's channel filters on sprint_id, so it never
// receives the UPDATE that moves a task out; boards hide tasks this map places elsewhere.
const MovedTasks = createContext<Record<string, string>>({});

// Wraps boards so tasks can be dragged between them. The server rejects moves across projects.
export function SprintDnd({ children }: { children: React.ReactNode }) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);
  const [moved, setMoved] = useState<Record<string, string>>({});
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.data.current?.sprintId === over.id) return;
    const result = await moveTask(String(active.id), String(over.id));
    setError(result.ok ? null : result.error);
    if (result.ok) setMoved((m) => ({ ...m, [active.id]: String(over.id) }));
  }

  return (
    <DndContext id={id} sensors={sensors} onDragEnd={onDragEnd}>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      <MovedTasks.Provider value={moved}>{children}</MovedTasks.Provider>
    </DndContext>
  );
}

// One sprint as a checklist and a drop target; tasks stay live through Realtime.
// sprintNames maps sprint id to name, for each task's origin label.
export function SprintBoard({
  sprint,
  projectName,
  sprintNames,
}: {
  sprint: BoardSprint;
  projectName?: string;
  sprintNames: Record<string, string>;
}) {
  const moved = useContext(MovedTasks);
  const live = useTasksLive(sprint.id);
  const tasks = live.filter((t) => (moved[t.id] ?? sprint.id) === sprint.id);
  const { setNodeRef, isOver } = useDroppable({ id: sprint.id });

  return (
    <section
      ref={setNodeRef}
      aria-label={sprint.name}
      className={`flex min-w-0 flex-col gap-3 rounded border p-4 ${isOver ? "border-accent" : ""}`}
    >
      <header className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold break-words">{projectName ?? sprint.name}</h2>
        <p className="break-words text-sm text-muted">
          {projectName && `${sprint.name}: `}
          {sprint.start_date} to {sprint.end_date}
        </p>
        <CarryOverButton sprintId={sprint.id} carried={sprint.carried_over_at !== null} />
      </header>
      {live.offline && (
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
              <TaskCard
                task={t}
                origin={t.origin_sprint_id && t.origin_sprint_id !== sprint.id ? sprintNames[t.origin_sprint_id] : undefined}
              />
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
