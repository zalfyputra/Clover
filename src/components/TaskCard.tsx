"use client";

import { useState } from "react";
import { deleteTask } from "@/app/actions/tasks";
import { TaskForm, type Task } from "@/components/TaskForm";

// Color per status plus a text label, so color is never the only cue.
const STATUS: Record<Task["status"], { label: string; dot: string }> = {
  todo: { label: "To do", dot: "bg-gray-400" },
  in_progress: { label: "In progress", dot: "bg-blue-500" },
  done: { label: "Done", dot: "bg-green-500" },
  cancelled: { label: "Cancelled", dot: "bg-red-500" },
};

export function TaskCard({ task }: { task: Task }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    const result = await deleteTask(task.id);
    setError(result.ok ? null : result.error);
  }

  return (
    <article className="flex flex-col gap-2 rounded border p-3">
      {editing ? (
        <TaskForm task={task} onDone={() => setEditing(false)} />
      ) : (
        <>
          <h3 className={`font-medium ${task.status === "cancelled" ? "text-muted line-through" : ""}`}>
            {task.title}
          </h3>
          {task.description && <p>{task.description}</p>}
          <p className="flex items-center gap-2 text-sm">
            <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${STATUS[task.status].dot}`} />
            {STATUS[task.status].label} · {task.story_points} pts
            {task.due_date && ` · due ${task.due_date}`}
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button type="button" onClick={() => setEditing(!editing)} className="rounded border px-3 py-1">
          {editing ? "Cancel" : "Edit"}
        </button>
        <button type="button" onClick={remove} className="rounded border px-3 py-1">
          Delete
        </button>
      </div>
    </article>
  );
}
