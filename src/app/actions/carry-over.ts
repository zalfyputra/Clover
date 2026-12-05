"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { createServerClient, getUser } from "@/lib/supabase/server";
import type { Result } from "@/lib/schemas";

const sprintUuid = z.uuid("Invalid sprint id");

// Messages raised by carry_over_sprint (supabase/migrations/0004_carry_over.sql).
const messages: Record<string, string> = {
  "no next sprint": "Create the next sprint in this project first.",
  "already carried over": "This sprint was already carried over.",
  "sprint not found": "Sprint not found",
};

export async function carryOverSprint(sprintId: string): Promise<Result<{ carried: number }>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsedId = sprintUuid.safeParse(sprintId);
  if (!parsedId.success) return { ok: false, error: parsedId.error.issues[0].message };

  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("carry_over_sprint", { p_sprint_id: parsedId.data });
  if (error) return { ok: false, error: messages[error.message] ?? error.message };

  refresh();
  return { ok: true, carried: data as number };
}
