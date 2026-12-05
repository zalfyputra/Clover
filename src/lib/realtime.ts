"use client";

import { useEffect, useMemo, useState } from "react";
import type { Task } from "@/components/TaskForm";
import { createBrowserClient } from "@/lib/supabase/client";

const TASK_COLUMNS =
  "id, sprint_id, title, description, status, due_date, assignees, priority, tags, story_points, carried_from_task_id";

export type TaskChange = {
  eventType: "INSERT" | "UPDATE" | "DELETE";
  new: Partial<Task>;
  old: Partial<Task>;
};

// Pure merge of one postgres_changes event into the sprint's task list, keyed by id.
export function mergeTaskChange(tasks: Task[], sprintId: string, change: TaskChange): Task[] {
  if (change.eventType === "DELETE") return tasks.filter((t) => t.id !== change.old.id);
  const row = change.new as Task;
  if (row.sprint_id !== sprintId) return tasks.filter((t) => t.id !== row.id);
  return tasks.some((t) => t.id === row.id) ? tasks.map((t) => (t.id === row.id ? row : t)) : [...tasks, row];
}

// The array also carries `offline`: true while the channel status is not SUBSCRIBED, for the banner.
export type LiveTasks = Task[] & { offline: boolean };

// RLS on tasks gates which events arrive: the browser client's session token is sent to Realtime.
export function useTasksLive(sprintId: string): LiveTasks {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<string>("CONNECTING");

  useEffect(() => {
    const supabase = createBrowserClient();
    let active = true;
    const channel = supabase
      .channel(`tasks:${sprintId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `sprint_id=eq.${sprintId}` },
        (payload) => setTasks((prev) => mergeTaskChange(prev, sprintId, payload as unknown as TaskChange)),
      )
      .subscribe(async (s) => {
        if (!active) return;
        setStatus(s);
        if (s !== "SUBSCRIBED") return;
        // Load the snapshot after subscribing, so later edits are not missed; also resyncs after a reconnect.
        const { data, error } = await supabase.from("tasks").select(TASK_COLUMNS).eq("sprint_id", sprintId);
        if (!active) return;
        if (error) setStatus("CHANNEL_ERROR");
        else setTasks(data as Task[]);
      });
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [sprintId]);

  return useMemo(() => Object.assign([...tasks], { offline: status !== "SUBSCRIBED" }), [tasks, status]);
}
