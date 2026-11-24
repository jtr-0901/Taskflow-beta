# TaskFlow — Smart To-Do Management Application

TaskFlow is a full-stack task management and productivity application built with **React, TypeScript, Tailwind CSS, Shadcn/UI, Recharts, date-fns**, and **Supabase** (Authentication, PostgreSQL with Row Level Security, Storage, and Edge Functions).

---

## Features

- **Supabase Authentication**: Email/password registration with validation, login with show/hide password, password reset email flow, session persistence, and route protection.
- **Dashboard & Live Metrics**: Personalized greeting, 4 dynamic KPI cards (Total, Completed, Pending, Overdue), weekly completion chart, monthly completed count, and completion rate.
- **Full Task CRUD**: Create, edit, duplicate, complete/reopen, change priority (`High`, `Medium`, `Low`), set due dates/times/reminders, tags, and delete with confirmation dialog.
- **Categories & Organization**: 7 default categories (`Personal`, `Work`, `College`, `Projects`, `Health`, `Shopping`, `Other`) automatically seeded per user, plus custom category creation, renaming, and deletion.
- **Filtering, Sorting & Search**: Filter by All, Today, Upcoming, Overdue, Completed, Pending, In Progress, High Priority, or Category; sort by due date, priority, recency, or alphabetical order; debounced live search across title, description, category, and tags.
- **Calendar View**: Monthly grid, Weekly agenda, and Daily task overview with priority indicators and interactive date/task inspection.
- **Productivity Analytics**: Recharts visualizations for daily, weekly, and monthly productivity, most productive day, category distribution, and priority breakdown.
- **Notifications & Scheduled Background Reminders**: In-app notification center for upcoming/overdue tasks and CRUD events, plus a scheduled Supabase Edge Function (`send-task-reminders`) for background email reminders when the browser is closed.
- **Profile, Storage & Themes**: Display name editing, Supabase Storage avatar upload, password updates, notification preferences, Light/Dark/System theme persistence, and complete self-service account deletion.

---

## 1. Creating & Configuring a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In your Supabase Dashboard, navigate to **Project Settings -> API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`) — *Never expose `service_role` in frontend code.*
3. Navigate to **SQL Editor** and execute the setup scripts in order:
   1. `supabase/schema.sql` — creates `profiles`, `categories`, `tasks`, `notifications`, triggers, indexes, default category seeding on signup, and `delete_my_account()`.
   2. `supabase/rls.sql` — enables Row Level Security and strict `auth.uid()` policies on every table.
   3. `supabase/storage.sql` — creates the `avatars` Storage bucket and per-user folder policies.
4. *(Optional)* Under **Authentication -> URL Configuration**, add your local URL (`http://localhost:3000`) and Vercel production URL to **Redirect URLs** for password reset links.

---

## 2. Background Email Reminders (Supabase Edge Function)

Browser timers cannot reliably fire when a tab or browser is closed. To enable background email reminders:

1. Install the Supabase CLI and log in:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```
2. Set the required secrets on your Supabase project:
   ```bash
   npx supabase secrets set RESEND_API_KEY=your_resend_api_key REMINDER_FROM_EMAIL="TaskFlow <reminders@yourdomain.com>"
   ```
3. Deploy the Edge Function:
   ```bash
   npx supabase functions deploy send-task-reminders
   ```
4. In the Supabase Dashboard under **Database -> Cron (pg_cron)** or **Edge Functions -> Schedules**, schedule `send-task-reminders` to run every 5 minutes.

---

## 3. Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
3. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

> **Preview Sandbox**: If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not yet set in `.env`, TaskFlow displays a clear setup notice on the login screen and lets you explore an in-memory Interactive Preview Sandbox without failing startup. Once you add your Supabase credentials, TaskFlow connects directly to your Supabase project.

---

## 4. Deploying to Vercel

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [vercel.com](https://vercel.com).
3. Set the Framework Preset to **Vite**, Build Command to `npm run build`, and Output Directory to `dist` (`vercel.json` is already configured for SPA client-side routing).
4. Add environment variables in **Vercel Project Settings -> Environment Variables**:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy! Add your Vercel domain to **Supabase -> Authentication -> URL Configuration -> Redirect URLs**.
