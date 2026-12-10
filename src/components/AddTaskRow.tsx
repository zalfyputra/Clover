"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { createTask } from "@/app/actions/tasks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Status } from "@/lib/task";

export function AddTaskRow({
  sprintId,
  status,
  adding,
  onAddingChange,
}: {
  sprintId: string;
  status: Status;
  adding: boolean;
  onAddingChange: (adding: boolean) => void;
}) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function close() {
    setTitle("");
    setError(null);
    onAddingChange(false);
  }

  async function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") return close();
    if (e.key !== "Enter" || pending) return;
    e.preventDefault();
    setPending(true);
    const result = await createTask({ sprint_id: sprintId, title, status });
    setPending(false);
    if (!result.ok) return setError(result.error);
    // Stay open for the next title; the row arrives through the live list.
    setTitle("");
    setError(null);
  }

  if (!adding) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="ml-2 text-muted-foreground"
        onClick={() => onAddingChange(true)}
      >
        <Plus />
        Add task
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-1 px-2 pt-1">
      <Input
        autoFocus
        aria-label="Task title"
        placeholder="Task title, Enter to add, Esc to cancel"
        value={title}
        readOnly={pending}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${sprintId}-${status}-add-error` : undefined}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={onKeyDown}
      />
      {error && (
        <p id={`${sprintId}-${status}-add-error`} role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
