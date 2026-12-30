import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

type TaskStatus = "TODO" | "IN_PROGRESS" | "COMPLETED";
type TaskPriority = "LOW" | "MEDIUM" | "HIGH";

type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
};

type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
};

type TaskForm = {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
};

type AiAnalysis = {
  priority: TaskPriority;
  reason: string;
  recommendation: string;
};

const initialForm: TaskForm = {
  title: "",
  description: "",
  status: "TODO",
  priority: "MEDIUM",
  dueDate: "",
};

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<User | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [form, setForm] = useState<TaskForm>(initialForm);
  const [aiResult, setAiResult] = useState<AiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const [debouncedSearch, setDebouncedSearch] = useState("");

  // LOAD USER AND TASKS
  const loadData = async () => {
    try {
      setError("");

      const [userResponse, taskResponse] = await Promise.all([
        api.get("/auth/me"),
        api.get("/tasks"),
      ]);

      setUser(userResponse.data);
      setTasks(taskResponse.data);
    } catch (err: any) {
      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setError("Gagal mengambil data. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);

    return () => clearTimeout(timer);
  }, [search]);

  // STATISTICS
  const statistics = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((task) => task.status === "TODO").length,
      progress: tasks.filter((task) => task.status === "IN_PROGRESS").length,
      completed: tasks.filter((task) => task.status === "COMPLETED").length,
    };
  }, [tasks]);

  // FILTER TASKS
  const filteredTasks = useMemo(() => {
    const keyword = debouncedSearch.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(keyword) ||
        (task.description || "").toLowerCase().includes(keyword);

      const matchesStatus =
        statusFilter === "ALL" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || task.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [tasks, debouncedSearch, statusFilter, priorityFilter]);
  // OPEN CREATE MODAL
  const openCreateModal = () => {
    setEditingTask(null);
    setForm(initialForm);
    setAiResult(null);
    setAiError("");
    setError("");
    setShowModal(true);
  };

  // ANALYZE TASK WITH AI
  const handleAnalyzeAI = async () => {
    if (!form.title.trim()) {
      setAiError("Masukkan judul task terlebih dahulu.");
      return;
    }

    setAiLoading(true);
    setAiResult(null);
    setAiError("");

    try {
      const response = await api.post("/ai/analyze", {
        title: form.title.trim(),
        description: form.description.trim(),
      });

      const result = response.data.data as AiAnalysis;

      if (
        !result ||
        !["LOW", "MEDIUM", "HIGH"].includes(result.priority) ||
        typeof result.reason !== "string" ||
        typeof result.recommendation !== "string"
      ) {
        throw new Error("Format respons AI tidak sesuai.");
      }

      setAiResult(result);
      setForm((previous) => ({
        ...previous,
        priority: result.priority,
      }));
    } catch (err: any) {
      const message = err.response?.data?.message || err.message;
      setAiError(
        Array.isArray(message)
          ? message.join(", ")
          : message || "Gagal menganalisis task menggunakan AI.",
      );
    } finally {
      setAiLoading(false);
    }
  };

  // OPEN EDIT MODAL
  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
    });
    setAiResult(null);
    setAiError("");
    setError("");
    setShowModal(true);
  };

  // CLOSE MODAL
  const closeModal = () => {
    setShowModal(false);
    setEditingTask(null);
    setForm(initialForm);
    setAiResult(null);
    setAiError("");
  };

  // CREATE OR UPDATE TASK
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setSaving(true);
    setError("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      status: form.status,
      priority: form.priority,
      dueDate: form.dueDate
        ? new Date(`${form.dueDate}T12:00:00`).toISOString()
        : null,
    };

    try {
      if (editingTask) {
        const response = await api.patch(`/tasks/${editingTask.id}`, payload);

        setTasks((previous) =>
          previous.map((task) =>
            task.id === editingTask.id ? response.data : task,
          ),
        );
      } else {
        const response = await api.post("/tasks", payload);

        setTasks((previous) => [response.data, ...previous]);
      }

      closeModal();
    } catch (err: any) {
      const message = err.response?.data?.message;

      setError(
        Array.isArray(message)
          ? message.join(", ")
          : message || "Gagal menyimpan tugas.",
      );
    } finally {
      setSaving(false);
    }
  };

  // UPDATE STATUS
  const handleStatusChange = async (task: Task, status: TaskStatus) => {
    try {
      const response = await api.patch(`/tasks/${task.id}`, {
        status,
      });

      setTasks((previous) =>
        previous.map((item) => (item.id === task.id ? response.data : item)),
      );
    } catch {
      setError("Gagal mengubah status tugas.");
    }
  };

  // DELETE TASK
  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus tugas ini?",
    );

    if (!confirmed) return;

    try {
      await api.delete(`/tasks/${id}`);

      setTasks((previous) => previous.filter((task) => task.id !== id));
    } catch {
      setError("Gagal menghapus tugas.");
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Token tetap dihapus di frontend.
    } finally {
      localStorage.removeItem("access_token");
      navigate("/login", { replace: true });
    }
  };

  // LOADING
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-500">Memuat Dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* NAVBAR */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 font-bold text-white">
              T
            </div>

            <div>
              <h1 className="font-bold text-slate-900">Task Management AI</h1>

              <p className="text-xs text-slate-500">Manage your productivity</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.name}
              </p>

              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="mx-auto max-w-7xl px-5 py-8">
        {/* PAGE TITLE */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm text-slate-500">Overview</p>

            <h2 className="mt-1 text-3xl font-bold text-slate-900">
              Dashboard
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Selamat datang kembali, {user?.name}.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            + Tambah Tugas
          </button>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-6 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            <span>{error}</span>

            <button onClick={() => setError("")} className="font-bold">
              ×
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Tasks</p>

            <h3 className="mt-3 text-3xl font-bold text-slate-900">
              {statistics.total}
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">To Do</p>

            <h3 className="mt-3 text-3xl font-bold text-slate-500">
              {statistics.todo}
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">In Progress</p>

            <h3 className="mt-3 text-3xl font-bold text-blue-600">
              {statistics.progress}
            </h3>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Completed</p>

            <h3 className="mt-3 text-3xl font-bold text-green-600">
              {statistics.completed}
            </h3>
          </div>
        </div>

        {/* TASK SECTION */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900">My Tasks</h3>

                <p className="mt-1 text-sm text-slate-500">
                  Kelola dan pantau semua tugas kamu.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari tugas..."
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-500"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="TODO">To Do</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none"
                >
                  <option value="ALL">Semua Prioritas</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
            </div>
          </div>

          {/* TASK LIST */}
          <div className="divide-y divide-slate-100">
            {filteredTasks.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
                  📝
                </div>

                <h4 className="font-semibold text-slate-800">
                  Belum ada tugas
                </h4>

                <p className="mt-2 text-sm text-slate-500">
                  Coba tambah tugas baru atau ubah filter pencarian.
                </p>
              </div>
            ) : (
              filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-4 p-5 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-semibold text-slate-900">
                        {task.title}
                      </h4>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          task.priority === "HIGH"
                            ? "bg-red-100 text-red-700"
                            : task.priority === "MEDIUM"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-green-100 text-green-700"
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      {task.description || "Tidak ada deskripsi."}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Deadline:{" "}
                      {task.dueDate
                        ? new Date(task.dueDate).toLocaleDateString("id-ID")
                        : "Tidak ada deadline"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        handleStatusChange(task, e.target.value as TaskStatus)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium outline-none"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>

                    <button
                      onClick={() => openEditModal(task)}
                      className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(task.id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </main>

      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 py-6">
          <div className="max-h-full w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingTask ? "Edit Task" : "Create New Task"}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Lengkapi informasi tugas kamu.
                </p>
              </div>

              <button
                onClick={closeModal}
                className="text-2xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Task Title
                </label>

                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    setAiResult(null);
                    setAiError("");
                  }}
                  placeholder="Contoh: Mengerjakan tugas pemrograman"
                  required
                  minLength={2}
                  maxLength={150}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(e) => {
                    setForm({ ...form, description: e.target.value });
                    setAiResult(null);
                    setAiError("");
                  }}
                  placeholder="Deskripsikan tugas kamu..."
                  rows={4}
                  className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleAnalyzeAI}
                  disabled={aiLoading || !form.title.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {aiLoading ? (
                    <>
                      <span className="animate-spin">⟳</span>
                      Sedang menganalisis...
                    </>
                  ) : (
                    <>✨ Analyze with AI</>
                  )}
                </button>

                {aiError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                    {aiError}
                  </div>
                )}

                {aiResult && (
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="font-bold text-slate-900">
                        ✨ AI Analysis Result
                      </h4>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          aiResult.priority === "HIGH"
                            ? "bg-red-100 text-red-700"
                            : aiResult.priority === "MEDIUM"
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-green-100 text-green-700"
                        }`}
                      >
                        {aiResult.priority}
                      </span>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Alasan
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {aiResult.reason}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Rekomendasi
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {aiResult.recommendation}
                      </p>
                    </div>

                    <p className="text-xs text-blue-700">
                      Prioritas otomatis diperbarui. Kamu tetap bisa mengubahnya
                      secara manual.
                    </p>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Status
                  </label>

                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as TaskStatus,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none"
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-700">
                    Priority
                  </label>

                  <select
                    value={form.priority}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        priority: e.target.value as TaskPriority,
                      })
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Due Date
                </label>

                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingTask
                      ? "Simpan Perubahan"
                      : "Tambah Tugas"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
