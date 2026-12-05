"use server";

import { refresh } from "next/cache";
import { createServerClient, getUser } from "@/lib/supabase/server";
import { projectInput, type ProjectInput, type Result } from "@/lib/schemas";

export async function createProject(input: ProjectInput): Promise<Result> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsed = projectInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  const { error } = await supabase
    .from("projects")
    .insert({ owner_id: user.id, name: parsed.data.name });
  if (error) return { ok: false, error: error.message };

  refresh();
  return { ok: true };
}
