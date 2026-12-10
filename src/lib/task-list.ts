import { PRIORITIES, type Status, type Task } from "./task";

export type SortField = "created" | "name" | "due" | "priority" | "points";
export type SortDir = "asc" | "desc";
export type Sort = { field: SortField; dir: SortDir };

export const STATUS_ORDER: readonly Status[] = ["in_progress", "todo", "done", "cancelled"];

export const STATUS_LABEL: Record<Status, string> = {
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  cancelled: "Cancelled",
};

const FIELDS: readonly SortField[] = ["created", "name", "due", "priority", "points"];

export function parseSort(params: { sort?: string | string[]; dir?: string | string[] }): Sort {
  const sort = [params.sort].flat()[0];
  const dir = [params.dir].flat()[0];
  return {
    field: FIELDS.includes(sort as SortField) ? (sort as SortField) : "created",
    dir: dir === "desc" ? "desc" : "asc",
  };
}

function key(t: Task, field: SortField): string | number | null {
  switch (field) {
    case "created":
      return Date.parse(t.created_at);
    case "name":
      return t.title.toLowerCase();
    case "due":
      return t.due_date;
    case "priority":
      return t.priority === null ? null : PRIORITIES.indexOf(t.priority);
    case "points":
      // 0 points counts as unestimated, so it sorts last like other empties.
      return t.story_points === 0 ? null : t.story_points;
  }
}

export function sortTasks(tasks: Task[], sort: Sort): Task[] {
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...tasks].sort((a, b) => {
    const ka = key(a, sort.field);
    const kb = key(b, sort.field);
    if (ka !== kb) {
      // Nulls go last regardless of direction.
      if (ka === null) return 1;
      if (kb === null) return -1;
      return (ka < kb ? -1 : 1) * sign;
    }
    return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
  });
}

export function groupTasks(tasks: Task[], sort: Sort): { status: Status; tasks: Task[] }[] {
  const sorted = sortTasks(tasks, sort);
  return STATUS_ORDER.map((status) => ({
    status,
    tasks: sorted.filter((t) => t.status === status),
  }));
}

export function nextStatus(s: Status): Status {
  if (s === "todo") return "in_progress";
  if (s === "in_progress") return "done";
  return s;
}

export function sumPoints(tasks: Task[]): string {
  const total = tasks.reduce((sum, t) => sum + t.story_points, 0);
  return String(Math.round(total * 10) / 10);
}
