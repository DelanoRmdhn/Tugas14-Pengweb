# Task Management AI

**Task Management AI** merupakan aplikasi manajemen tugas berbasis web yang dirancang untuk membantu pengguna mengatur, mengelola, dan memantau aktivitas sehari-hari secara lebih terstruktur dan efisien.

Aplikasi ini mengintegrasikan teknologi Artificial Intelligence (AI) untuk membantu pengguna menentukan tingkat prioritas suatu tugas berdasarkan judul dan deskripsi yang diberikan. Dengan adanya fitur AI Priority Assistant, pengguna dapat memperoleh rekomendasi prioritas beserta alasan dan saran pengerjaan tugas.

## Fitur Utama

- **User Authentication** — Registrasi, login, dan logout pengguna.
- **Task Management** — Membuat, melihat, mengedit, dan menghapus tugas.
- **Task Status** — Mengelola status tugas seperti To Do, In Progress, dan Completed.
- **Task Priority** — Mengatur tingkat prioritas tugas berdasarkan tingkat kepentingannya.
- **AI Priority Assistant** — Menganalisis tugas dan memberikan rekomendasi prioritas menggunakan AI.
- **Task Statistics** — Menampilkan ringkasan jumlah tugas berdasarkan status.
- **Search & Filter** — Mempermudah pencarian dan penyaringan tugas berdasarkan judul, deskripsi, status, dan prioritas.

## Teknologi yang Digunakan

| Bagian | Teknologi |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | NestJS, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT |
| AI Integration | Groq API |
| Deployment | Railway |

## Arsitektur Aplikasi

Aplikasi menggunakan arsitektur client-server. Frontend React berkomunikasi dengan backend NestJS melalui REST API. Backend bertanggung jawab menangani autentikasi, pengelolaan data tugas, dan integrasi AI. Data pengguna serta tugas disimpan dalam database PostgreSQL menggunakan Prisma ORM.

## Live Application

- **Frontend:** https://zippy-flow-production-5e2939ad.up.railway.app
- **Backend:** https://tugas14-pengweb-production.up.railway.app

## Tujuan Pengembangan

Proyek ini dikembangkan sebagai implementasi pembelajaran pengembangan aplikasi full-stack, mulai dari pembangunan antarmuka pengguna, pengembangan REST API, pengelolaan database, autentikasi, hingga integrasi Artificial Intelligence dan deployment ke lingkungan production.

