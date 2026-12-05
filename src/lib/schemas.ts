import { z } from "zod";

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

export type Result = { ok: true } | { ok: false; error: string };

export type ProjectInput = z.infer<typeof projectInput>;
export type SprintInput = z.infer<typeof sprintInput>;
