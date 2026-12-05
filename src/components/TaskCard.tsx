"use client";

import { useState } from "react";
import { deleteTask } from "@/app/actions/tasks";
import { TaskForm, type Task } from "@/components/TaskForm";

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
          <h3 className="font-medium">{task.title}</h3>
          {task.description && <p>{task.description}</p>}
          <p className="text-sm">
            {task.status.replace("_", " ")} · {task.story_points} pts
            {task.due_date && ` · due ${task.due_date}`}
          </p>
        </>
      )}
      {error && (
        <p role="alert" className="text-red-600">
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
