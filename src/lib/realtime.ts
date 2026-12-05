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

// Replays events that arrived while the snapshot load was in flight over that snapshot, in arrival order.
// Each merge is idempotent, so an event the snapshot already reflects is harmless.
export function replayChanges(snapshot: Task[], sprintId: string, buffered: TaskChange[]): Task[] {
  return buffered.reduce((tasks, change) => mergeTaskChange(tasks, sprintId, change), snapshot);
}

// The array also carries `offline` for the banner: true while the channel is not SUBSCRIBED or the snapshot
// load failed, except during the first 2 seconds of the initial connect, so the page does not flash.
export type LiveTasks = Task[] & { offline: boolean };

const CONNECT_GRACE_MS = 2000;

// RLS on tasks gates which events arrive: the browser client's session token is sent to Realtime.
export function useTasksLive(sprintId: string): LiveTasks {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [status, setStatus] = useState<string>("CONNECTING");
  const [graceOver, setGraceOver] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setGraceOver(true), CONNECT_GRACE_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const supabase = createBrowserClient();
    let active = true;
    // Non-null while a snapshot load is in flight: events go here and are replayed over the snapshot.
    let buffer: TaskChange[] | null = null;
    const channel = supabase
      .channel(`tasks:${sprintId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `sprint_id=eq.${sprintId}` },
        (payload) => {
          const change = payload as unknown as TaskChange;
          if (buffer) buffer.push(change);
          else setTasks((prev) => mergeTaskChange(prev, sprintId, change));
        },
      )
      .subscribe(async (s) => {
        if (!active) return;
        setStatus(s);
        if (s !== "SUBSCRIBED") return;
        // Load the snapshot after subscribing, so later edits are not missed; also resyncs after a reconnect.
        const pending: TaskChange[] = [];
        buffer = pending;
        const { data, error } = await supabase.from("tasks").select(TASK_COLUMNS).eq("sprint_id", sprintId);
        const latest = buffer === pending;
        if (latest) buffer = null;
        if (!active || !latest) return;
        if (error) {
          setStatus("CHANNEL_ERROR");
          // Keep the buffered edits on top of what we already had rather than dropping them.
          setTasks((prev) => replayChanges(prev, sprintId, pending));
        } else setTasks(replayChanges(data as Task[], sprintId, pending));
      });
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [sprintId]);

  const offline = status !== "SUBSCRIBED" && (graceOver || status !== "CONNECTING");
  return useMemo(() => Object.assign([...tasks], { offline }), [tasks, offline]);
}
