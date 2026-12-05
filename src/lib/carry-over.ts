import type { TaskFields } from "@/lib/schemas";

export type Task = TaskFields & {
  id: string;
  origin_sprint_id: string | null;
  carried_from_task_id: string | null;
};

export type NewTask = TaskFields & {
  sprint_id: string;
  origin_sprint_id: string | null;
  carried_from_task_id: string;
};

// Mirrors the insert in carry_over_sprint (supabase/migrations/0004_carry_over.sql); keep them in sync.
export function successorFields(original: Task, nextSprintId: string): NewTask {
  return {
    title: original.title,
    description: original.description,
    status: "todo",
    due_date: original.due_date,
    assignees: [...original.assignees],
    priority: original.priority,
    tags: [...original.tags],
    story_points: 0.5,
    origin_sprint_id: original.origin_sprint_id,
    carried_from_task_id: original.id,
    sprint_id: nextSprintId,
  };
}
