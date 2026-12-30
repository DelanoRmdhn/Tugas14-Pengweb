export interface Task {
  id: number;
  title: string;
  status: "TODO" | "IN_PROGRESS" | "COMPLETED";
  priority: "LOW" | "MEDIUM" | "HIGH";
}

export function validateTaskTitle(title: string): boolean {
  return (
    typeof title === "string" &&
    title.trim().length >= 2 &&
    title.trim().length <= 80
  );
}

export function filterTasks(tasks: Task[], keyword: string): Task[] {
  const search = keyword.trim().toLowerCase();

  if (!search) return tasks;

  return tasks.filter((task) => task.title.toLowerCase().includes(search));
}

export function getTaskStatistics(tasks: Task[]) {
  return {
    total: tasks.length,
    completed: tasks.filter((task) => task.status === "COMPLETED").length,
    inProgress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
    todo: tasks.filter((task) => task.status === "TODO").length,
  };
}
