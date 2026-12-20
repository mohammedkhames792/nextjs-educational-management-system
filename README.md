<div align="center">

# 🎓 Northfield Academy — Education Management System

**A polished, role-based school management dashboard built with Next.js (App Router) and TypeScript.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/State-Zustand-443E38?style=flat)](https://zustand.docs.pmnd.rs/)

[Features](#-features) · [Screenshots](#-screenshots) · [Demo accounts](#-demo-accounts) · [Getting started](#-getting-started) · [Architecture](#-architecture)

</div>

---

## 📖 Overview

Northfield Academy is a **frontend-only** school management platform. It covers the day-to-day workflows of an institution — students, teachers, classes, courses, attendance, exams and grades, assignments, timetables, fees and reports — and tailors the experience to three roles: **Administrator**, **Teacher** and **Student**.

All data lives in the browser (`localStorage`), so the project runs with **no backend, no database and no external services**. It is an ideal showcase of complex, interconnected UI state, strict typing and business rules, or a starting point for a real product once a backend is added.

> ⚠️ **Note:** Authentication and role permissions are simulated on the client for demonstration purposes. Do not use this approach for real user data.

---
## Live demo

[Open the live demo](https://nextjs-educational-management-syste.vercel.app/)

## 📸 Screenshots

<table>
  <tr>
    <td><img src="./public/screenshots/login.png" alt="Sign-in page with demo account shortcuts" /><br/><sub><b>Sign in</b> — one-click demo accounts for each role</sub></td>
    <td><img src="./public/screenshots/admin-dashboard.png" alt="Administrator overview dashboard" /><br/><sub><b>Administrator overview</b> — KPIs, enrollment and attendance analytics</sub></td>
  </tr>
  <tr>
    <td><img src="./public/screenshots/timetable.png" alt="Weekly class timetable" /><br/><sub><b>Timetable</b> — weekly grid by class, teacher, subject or room</sub></td>
    <td><img src="./public/screenshots/student-dashboard.png" alt="Student dashboard" /><br/><sub><b>Student portal</b> — attendance, grades, assignments and fees</sub></td>
  </tr>
  <tr>
    <td><img src="./public/screenshots/exams-grades.png" alt="Exams and grades page" /><br/><sub><b>Exams & grades</b> — scheduling, score entry and automatic grading</sub></td>
    <td><img src="./public/screenshots/fees-payments.png" alt="Fees and payments page" /><br/><sub><b>Fees & payments</b> — balances, payment history and receipts</sub></td>
  </tr>
  <tr>
    <td><img src="./public/screenshots/teacher-dashboard.png" alt="Teacher dashboard" /><br/><sub><b>Teacher dashboard</b> — today's lessons, attendance to take and reviews</sub></td>
    <td><img src="./public/screenshots/reports.png" alt="Reports page" /><br/><sub><b>Reports</b> — filterable analytics with CSV export</sub></td>
  </tr>
</table>

<p align="center"><img src="./public/screenshots/mobile-dashboard.png" alt="Responsive mobile layout" width="260" /><br/><sub>Fully responsive layout on mobile</sub></p>

---

## ✨ Features

### 🔐 Role-based access
- Demo sign-in for **Administrator**, **Teacher** and **Student**, plus email/password login with validation
- "Remember me" (persistent `localStorage` session vs. per-tab `sessionStorage`)
- Role-specific navigation and protected routes; unauthorized pages show an access-restricted state

### 🏫 Academic management
- **Students** — full CRUD, search, filters, sorting, status tracking (`Active`, `Inactive`, `Graduated`, `Suspended`) and detailed profiles
- **Teachers** — profiles, subject and class assignments, employment status, with safeguards against orphaned records
- **Classes & courses** — capacity tracking, enrollments, class teachers and student transfers
- **Subjects** — curriculum management tied to classes, courses and exams

### 📅 Daily operations
- **Attendance** — daily registers per class (`Present`, `Absent`, `Late`, `Excused`), bulk actions, duplicate-entry prevention and automatic attendance rates
- **Timetable** — weekly grid with **conflict detection** for teachers, classes and rooms
- **Assignments** — `Draft → Published → Submitted → Graded` lifecycle with simulated file submissions and feedback

### 📊 Assessment & finance
- **Exams & grades** — score validation (`0` to max), automatic percentages, letter grades and pass/fail results
- **Fees & payments** — tuition and fee records, partial payments, receipts and status tracking (`Paid`, `Partially Paid`, `Pending`, `Overdue`)
- **Reports & analytics** — enrollment, attendance, academic performance, teachers, classes, courses and fees, with charts and CSV export

### 🎨 Experience
- Light and dark themes
- Global search, notification center with read tracking, and activity timeline
- Smooth page transitions, toast feedback and responsive layouts from mobile to desktop

---

## 🔑 Demo accounts

Sign in from the login page with one click, or use the credentials below. Every account uses the same password.

| Role | Email | Password | What you can explore |
| :--- | :--- | :--- | :--- |
| 🛡️ Administrator | `admin@northfield.edu` | `demo1234` | Full institution: students, teachers, classes, fees, reports, settings |
| 👩‍🏫 Teacher | `teacher@northfield.edu` | `demo1234` | Assigned classes, attendance, assignments, exams and grades |
| 🎒 Student | `student@northfield.edu` | `demo1234` | Courses, timetable, attendance, grades, assignments and fees |

Teachers and students created by an administrator can also sign in with their email address.

---

## 🛠️ Tech stack

| Category | Technology |
| :--- | :--- |
| Framework | [Next.js](https://nextjs.org/) 16 (App Router) with Turbopack |
| Language | [TypeScript](https://www.typescriptlang.org/) (strict mode) |
| UI | [React](https://react.dev/) 19, [Tailwind CSS](https://tailwindcss.com/) 4, [Lucide React](https://lucide.dev/) icons |
| State | [Zustand](https://zustand.docs.pmnd.rs/) with `persist` middleware |
| Data fetching | [TanStack Query](https://tanstack.com/query) |
| Forms & validation | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| Charts & dates | [Recharts](https://recharts.org/), [React Day Picker](https://daypicker.dev/), [date-fns](https://date-fns.org/) |
| Motion & feedback | [Framer Motion](https://www.framer.com/motion/), [Sonner](https://sonner.emilkowal.ski/) |

---

## 🏗️ Architecture

Business rules live in plain TypeScript modules, separate from the UI:

- **`stores/`** — Zustand stores, one per domain entity, persisted to `localStorage`
- **`services/`** — business logic and validation (scheduling conflicts, grading, fee rules, enrollment sync, permissions)
- **`lib/`** — pure helpers: grading scales, seed data, selectors, CSV export and schemas
- **`features/`** — page-level feature modules (dashboards, students, timetable, exams…)
- **`components/`** — shared UI primitives (tables, modals, forms, charts) and layout shell

Permissions are enforced both in the UI (hidden actions and routes) and in the service layer, so a disallowed action is rejected even if it is triggered programmatically.

### Project structure

```text
src/
├── app/            # App Router routes: (app) protected area, login, error & 404 pages
├── components/     # Layout shell, UI primitives, providers, chart theme
├── constants/      # Navigation, route roles, statuses, grade scales, demo accounts
├── features/       # Feature modules: dashboard, students, teachers, classes, courses,
│                   #   attendance, exams, assignments, timetable, fees, reports, settings
├── hooks/          # useScope (role-aware data), useIndex, useNotifications
├── lib/            # Grading, schemas, selectors, CSV, seed data, utilities
├── services/       # Business rules and validation for every module
├── stores/         # Zustand stores with localStorage persistence
└── types/          # Domain types and interfaces
```

---

## 🚀 Getting started

### Prerequisites
- **Node.js** 20.9 or newer
- **npm** (or any compatible package manager)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/mohammedkhames792/nextjs-educational-management-system.git
cd nextjs-educational-management-system

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with a demo account.

### Available scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the development server |
| `npm run build` | Create an optimized production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm run lint` | Run ESLint |

### Resetting the demo data
All data is stored in your browser. To restore the original seed data, clear the site's storage (DevTools → Application → Local Storage) or sign out and clear the `edu-*` keys.

---

## 👤 Author

[@mohammedkhames792](https://github.com/mohammedkhames792) on GitHub

<div align="center">

⭐ If you find this project useful, consider giving it a star.

</div>
