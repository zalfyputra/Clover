import { CheckCircle2, Circle, CircleDot, Flag, XCircle } from "lucide-react";
import Link from "next/link";
import type { Status, Task } from "@/lib/task";
import { cn } from "@/lib/utils";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// YYYY-MM-DD read as UTC so the shown day never shifts with the viewer's time zone.
export const formatDate = (day: string) => dateFormat.format(new Date(`${day}T00:00:00Z`));

const STATUS_ICON: Record<Status, { Icon: typeof Circle; color: string }> = {
  todo: { Icon: Circle, color: "text-status-todo" },
  in_progress: { Icon: CircleDot, color: "text-status-in-progress" },
  done: { Icon: CheckCircle2, color: "text-status-done" },
  cancelled: { Icon: XCircle, color: "text-status-cancelled" },
};

export function TaskRow({ task }: { task: Task }) {
  const { Icon, color } = STATUS_ICON[task.status];
  const closed = task.status === "done" || task.status === "cancelled";
  return (
    <li>
      <Link
        href={`/tasks/${task.id}`}
        className="flex items-start gap-3 rounded-md px-3 py-2 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", color)} />
        <span className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-4">
          <span
            className={cn(
              "min-w-0 flex-1 break-words",
              closed && "text-muted-foreground",
              task.status === "cancelled" && "line-through",
            )}
          >
            {task.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground md:justify-end">
            {task.due_date && <span>{formatDate(task.due_date)}</span>}
            {task.priority && (
              <span className="flex items-center gap-1 capitalize">
                <Flag aria-hidden className="size-3" />
                {task.priority}
              </span>
            )}
            {task.story_points > 0 && <span>{task.story_points} pts</span>}
          </span>
        </span>
      </Link>
    </li>
  );
}
