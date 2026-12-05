"use client";

import { useState } from "react";
import { createTask, updateTask } from "@/app/actions/tasks";
import type { TaskFields } from "@/lib/schemas";

export type Task = {
  id: string;
  sprint_id: string;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done" | "cancelled";
  due_date: string | null;
  assignees: string[];
  priority: string | null;
  tags: string[];
  story_points: number;
  origin_sprint_id: string | null;
  carried_from_task_id: string | null;
};

const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();
const orNull = (v: FormDataEntryValue | null) => text(v) || null;
const list = (v: FormDataEntryValue | null) =>
  text(v)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

// Pass sprintId to create a task, or task to edit one.
export function TaskForm({
  sprintId,
  task,
  onDone,
}: {
  sprintId?: string;
  task?: Task;
  onDone?: () => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const fields: TaskFields = {
      title: text(f.get("title")),
      description: orNull(f.get("description")),
      status: text(f.get("status")) as Task["status"],
      due_date: orNull(f.get("due_date")),
      assignees: list(f.get("assignees")),
      priority: orNull(f.get("priority")),
      tags: list(f.get("tags")),
      story_points: Number(text(f.get("story_points")) || 0),
    };
    const result = task
      ? await updateTask(task.id, fields)
      : await createTask({ ...fields, sprint_id: sprintId ?? "" });
    setError(result.ok ? null : result.error);
    if (result.ok) {
      if (!task) form.reset();
      onDone?.();
    }
  }

  const input = "rounded border px-2 py-1";
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        Title
        <input name="title" required defaultValue={task?.title} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Description
        <textarea name="description" defaultValue={task?.description ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Status
        <select name="status" defaultValue={task?.status ?? "todo"} className={input}>
          <option value="todo">To do</option>
          <option value="in_progress">In progress</option>
          <option value="done">Done</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        Due date
        <input name="due_date" type="date" defaultValue={task?.due_date ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Assignees (comma separated)
        <input name="assignees" defaultValue={task?.assignees.join(", ")} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Priority
        <input name="priority" defaultValue={task?.priority ?? ""} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Tags (comma separated)
        <input name="tags" defaultValue={task?.tags.join(", ")} className={input} />
      </label>
      <label className="flex flex-col gap-1">
        Story points
        <input
          name="story_points"
          type="number"
          min="0"
          max="999.9"
          step="0.1"
          defaultValue={task?.story_points ?? 0}
          className={input}
        />
      </label>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
      <button type="submit" className="self-start rounded border px-3 py-1">
        {task ? "Save task" : "Add task"}
      </button>
    </form>
  );
}
