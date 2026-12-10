import { z } from "zod";
import { PRIORITIES } from "@/lib/task";

const name = z.string().trim().min(1, "Name is required").max(200);

export const projectInput = z.object({ name });

export const sprintInput = z
  .object({
    project_id: z.uuid(),
    name,
    start_date: z.iso.date(),
    end_date: z.iso.date(),
  })
  // YYYY-MM-DD strings compare correctly as text.
  .refine((s) => s.end_date >= s.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  });

const optionalDate = z.iso.date().nullable().default(null);

// Fields a user may edit. owner_id, sprint_id, created_at are set server-side only.
export const taskFields = z.object({
  title: z.string().trim().min(1, "Title is required").max(500),
  description: z.string().max(10000).nullable().default(null),
  status: z.enum(["todo", "in_progress", "done", "cancelled"]).default("todo"),
  due_date: optionalDate,
  assignees: z.array(z.string().trim().min(1).max(200)).default([]),
  priority: z.enum(PRIORITIES).nullable().default(null),
  tags: z.array(z.string().trim().min(1).max(100)).default([]),
  // numeric(4,1) in the DB.
  story_points: z.number().min(0).max(999.9).default(0),
});

export const taskInput = taskFields.extend({ sprint_id: z.uuid() });

export const moveTaskInput = z.object({ id: z.uuid("Invalid task id"), sprintId: z.uuid("Invalid sprint id") });

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export type ProjectInput = z.infer<typeof projectInput>;
export type SprintInput = z.infer<typeof sprintInput>;
export type TaskFields = z.output<typeof taskFields>;
export type TaskInput = z.input<typeof taskInput>;
