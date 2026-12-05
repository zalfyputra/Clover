"use client";

import { useState } from "react";
import { carryOverSprint } from "@/app/actions/carry-over";

// Disabled once the sprint is carried; the server blocks a second run too.
export function CarryOverButton({ sprintId, carried }: { sprintId: string; carried: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setPending(true);
    const result = await carryOverSprint(sprintId);
    setPending(false);
    setError(result.ok ? null : result.error);
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={run}
        disabled={carried || pending}
        className="self-start rounded border px-3 py-1 disabled:opacity-50"
      >
        Carry over unfinished
      </button>
      {error && (
        <p role="alert" className="text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
