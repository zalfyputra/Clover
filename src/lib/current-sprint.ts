export type Sprint = { id: string; start_date: string; end_date: string };

// YYYY-MM-DD strings compare correctly as text; both bounds inclusive. Sprints in a project never overlap.
export function findCurrentSprint<S extends Sprint>(sprints: S[], today: string): S | null {
  return sprints.find((s) => s.start_date <= today && today <= s.end_date) ?? null;
}

// The client's local calendar date as YYYY-MM-DD (not UTC).
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
