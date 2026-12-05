"use server";

import { refresh } from "next/cache";
import { createServerClient, getUser } from "@/lib/supabase/server";
import { sprintInput, type SprintInput, type Result } from "@/lib/schemas";

export async function createSprint(input: SprintInput): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsed = sprintInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  // The composite FK (project_id, owner_id) rejects a project the user does not own.
  const { error } = await supabase.from("sprints").insert({ ...parsed.data, owner_id: user.id });
  if (error) return { ok: false, error: error.message };

  refresh();
  return { ok: true };
}
