export const PRIORITIES = ["urgent", "high", "normal", "low"] as const;
export type Priority = (typeof PRIORITIES)[number];
export type Status = "todo" | "in_progress" | "done" | "cancelled";

export type Task = {
  id: string;
  sprint_id: string;
  title: string;
  description: string | null;
  status: Status;
  due_date: string | null;
  assignees: string[];
  priority: Priority | null;
  tags: string[];
  story_points: number;
  created_at: string;
};
