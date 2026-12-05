"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createServerClient, getUser } from "@/lib/supabase/server";
import {
  moveTaskInput,
  taskFields,
  taskInput,
  type Result,
  type TaskFields,
  type TaskInput,
} from "@/lib/schemas";
import { canDeleteTask } from "@/lib/task-rules";

const taskId = z.uuid("Invalid task id");

export async function createTask(input: TaskInput): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsed = taskInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  // The composite FK (sprint_id, owner_id) rejects a sprint the user does not own.
  const { error } = await supabase.from("tasks").insert({
    ...parsed.data,
    owner_id: user.id,
    origin_sprint_id: parsed.data.sprint_id,
  });
  if (error) return { ok: false, error: error.message };

  refresh();
  return { ok: true };
}

export async function updateTask(id: string, input: TaskFields): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsedId = taskId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: parsedId.error.issues[0].message };
  const parsed = taskFields.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  // taskFields strips unknown keys, so only editable columns are written.
  const { data, error } = await supabase
    .from("tasks")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .eq("owner_id", user.id)
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Task not found" };

  refresh();
  return { ok: true };
}

// Moves a task to another sprint of the same project. Only sprint_id changes; origin and chain links stay.
export async function moveTask(id: string, sprintId: string): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsed = moveTaskInput.safeParse({ id, sprintId });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("sprint_id")
    .eq("id", parsed.data.id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (taskError) return { ok: false, error: taskError.message };
  if (!task) return { ok: false, error: "Task not found" };
  if (task.sprint_id === parsed.data.sprintId) return { ok: true };

  const { data: sprints, error: sprintError } = await supabase
    .from("sprints")
    .select("id, project_id")
    .in("id", [task.sprint_id, parsed.data.sprintId])
    .eq("owner_id", user.id);
  if (sprintError) return { ok: false, error: sprintError.message };
  const from = sprints.find((s) => s.id === task.sprint_id);
  const to = sprints.find((s) => s.id === parsed.data.sprintId);
  if (!to) return { ok: false, error: "Sprint not found" };
  if (from?.project_id !== to.project_id) {
    return { ok: false, error: "Tasks can only move to a sprint in the same project." };
  }

  // Matching the checked sprint_id makes the project check hold even if the task moved meanwhile.
  const { data, error } = await supabase
    .from("tasks")
    .update({ sprint_id: parsed.data.sprintId })
    .eq("id", parsed.data.id)
    .eq("owner_id", user.id)
    .eq("sprint_id", task.sprint_id)
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!data?.length) return { ok: false, error: "Task changed meanwhile. Try again." };

  refresh();
  return { ok: true };
}

export async function deleteTask(id: string): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsedId = taskId.safeParse(id);
  if (!parsedId.success) return { ok: false, error: parsedId.error.issues[0].message };

  const supabase = await createServerClient();
  const { data: task, error: loadError } = await supabase
    .from("tasks")
    .select("carried_from_task_id")
    .eq("id", parsedId.data)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (loadError) return { ok: false, error: loadError.message };
  if (!task) return { ok: false, error: "Task not found" };

  const { count, error: successorError } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("carried_from_task_id", parsedId.data);
  if (successorError) return { ok: false, error: successorError.message };

  if (!canDeleteTask({ carried_from_task_id: task.carried_from_task_id, hasSuccessor: (count ?? 0) > 0 })) {
    return { ok: false, error: "This task is part of a carry-over chain." };
  }

  // The FK on carried_from_task_id (on delete restrict) still backs this check if a successor appears meanwhile.
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", parsedId.data)
    .eq("owner_id", user.id);
  if (error) return { ok: false, error: error.message };

  refresh();
  return { ok: true };
}
