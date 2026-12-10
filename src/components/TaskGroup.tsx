"use client";

import { ChevronRight } from "lucide-react";
import { useId, useImperativeHandle, useState, type RefObject } from "react";
import { AddTaskRow } from "@/components/AddTaskRow";
import { TaskRow } from "@/components/TaskRow";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { Status, Task } from "@/lib/task";
import { STATUS_LABEL } from "@/lib/task-list";

export function TaskGroup({
  sprintId,
  status,
  tasks,
  openAddRef,
}: {
  sprintId: string;
  status: Status;
  tasks: Task[];
  openAddRef?: RefObject<(() => void) | null>;
}) {
  const [open, setOpen] = useState(status !== "done" && status !== "cancelled");
  const [adding, setAdding] = useState(false);
  const labelId = useId();
  useImperativeHandle(openAddRef, () => () => {
    setOpen(true);
    setAdding(true);
  });

  return (
    <Collapsible asChild open={open} onOpenChange={setOpen}>
      <section aria-labelledby={labelId} className="rounded-lg border bg-card">
        <CollapsibleTrigger className="group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight aria-hidden className="size-4 transition-transform group-data-[state=open]:rotate-90" />
          <span id={labelId}>{STATUS_LABEL[status]}</span>
          <span className="text-muted-foreground">{tasks.length}</span>
        </CollapsibleTrigger>
        <CollapsibleContent className="px-1 pb-2">
          <ul className="flex flex-col">
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
          <AddTaskRow sprintId={sprintId} status={status} adding={adding} onAddingChange={setAdding} />
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}
