import { describe, it, expect } from "vitest";
import {
  validateTaskTitle,
  filterTasks,
  getTaskStatistics,
  type Task,
} from "./taskUtils";

const tasks: Task[] = [
  { id: 1, title: "Belajar React", status: "TODO", priority: "HIGH" },
  {
    id: 2,
    title: "Mengerjakan laporan",
    status: "IN_PROGRESS",
    priority: "MEDIUM",
  },
  { id: 3, title: "Belajar JavaScript", status: "COMPLETED", priority: "LOW" },
];

describe("validateTaskTitle", () => {
  it("menerima judul yang valid", () => {
    // Arrange
    const title = "Belajar React";

    // Act
    const result = validateTaskTitle(title);

    // Assert
    expect(result).toBe(true);
  });

  it("menolak judul kosong", () => {
    const title = "   ";
    const result = validateTaskTitle(title);

    expect(result).toBe(false);
  });

  it("menolak judul lebih dari 80 karakter", () => {
    const title = "a".repeat(81);
    const result = validateTaskTitle(title);

    expect(result).toBe(false);
  });
});

describe("filterTasks", () => {
  it("menampilkan task sesuai kata kunci", () => {
    const result = filterTasks(tasks, "react");

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Belajar React");
  });

  it("mengabaikan perbedaan huruf besar dan kecil", () => {
    const result = filterTasks(tasks, "JAVASCRIPT");

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Belajar JavaScript");
  });

  it("mengembalikan semua task jika kata kunci kosong", () => {
    const result = filterTasks(tasks, " ");

    expect(result).toHaveLength(3);
  });
});

describe("getTaskStatistics", () => {
  it("menghitung seluruh status task", () => {
    const result = getTaskStatistics(tasks);

    expect(result).toEqual({
      total: 3,
      completed: 1,
      inProgress: 1,
      todo: 1,
    });
  });

  it("menghasilkan nol untuk daftar task kosong", () => {
    const result = getTaskStatistics([]);

    expect(result).toEqual({
      total: 0,
      completed: 0,
      inProgress: 0,
      todo: 0,
    });
  });

  it("menghitung semua task yang sudah selesai", () => {
    const completedTasks: Task[] = [
      { id: 1, title: "Task A", status: "COMPLETED", priority: "LOW" },
      { id: 2, title: "Task B", status: "COMPLETED", priority: "HIGH" },
    ];

    const result = getTaskStatistics(completedTasks);

    expect(result.completed).toBe(2);
    expect(result.todo).toBe(0);
    expect(result.inProgress).toBe(0);
  });
});
