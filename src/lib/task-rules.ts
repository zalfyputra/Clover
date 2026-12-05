// A task in a carry-over chain (successor or parent) cannot be deleted.
export function canDeleteTask(task: {
  carried_from_task_id: string | null;
  hasSuccessor: boolean;
}): boolean {
  return task.carried_from_task_id === null && !task.hasSuccessor;
}

export function canDeleteContainer(childCount: number): boolean {
  return childCount === 0;
}
