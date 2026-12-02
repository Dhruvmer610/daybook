# Daybook – daily task manager

Node.js + Express + EJS + MongoDB. Plan your day, schedule upcoming work, and generate
WhatsApp-ready team updates from one dashboard.

## Run it

1. Install Node 18+ and MongoDB (local, or a free MongoDB Atlas cluster).
2. In this folder:
   ```
   npm install
   cp .env.example .env      # edit MONGODB_URI if needed
   npm start                 # or: npm run dev
   ```
3. Open http://localhost:3000 and set your name in **Settings**.

## .env options

| Variable | Purpose |
|---|---|
| `PORT` | Server port (default 3000) |
| `MONGODB_URI` | Mongo connection string (default `mongodb://127.0.0.1:27017/daybook`) |
| `APP_TIMEZONE` | Decides what "today" means (default `Asia/Kolkata`) |
| `BASIC_AUTH_USER` / `BASIC_AUTH_PASS` | Optional login prompt. Set both if you deploy online. |

## Features

- **Dashboard**: progress ring, status counts, today's list, quick add (today or tomorrow), overdue panel, next 7 days, last 7 days chart.
- **Tasks**: add, edit, delete; status (pending, in progress, blocked, completed); priority; category; details; progress update. Tick circle completes a task. Views for today, tomorrow, upcoming, overdue, completed, all. Search and filters.
- **Planner**: 7-day board, per-day quick add, move any task to another date, move all overdue tasks in one click, week navigation.
- **Projects**: each task has a Project (e.g. `NTT – IN-BOM-MUK1 (Work Permit)`). Messages group tasks by project, numbered, bullets under each.
- **Reports**: pick a day and add an optional note. Four editable messages:
  day summary (completed / in progress / pending / blocked), tomorrow's plan, end-of-day (both in one), morning plan.
  Copy or open in WhatsApp (text prefilled). Button to carry unfinished tasks to the next day.
- **Settings**: name, plan greeting (default `Good Morning Team,`), sign-off (default `Thank you.`), optional WhatsApp number (digits with country code).

## Structure

```
server.js              app entry
models/                Task, Settings (Mongoose)
routes/tasks.js        task CRUD, status, reschedule, bulk carry
routes/pages.js        dashboard, planner, reports, settings
services/messages.js   WhatsApp message builders
middleware/            basic auth, shared view locals
utils/                 date + task helpers (dates stored as YYYY-MM-DD)
views/                 EJS pages and partials
public/                CSS + small client script
```

Notes: WhatsApp cannot open a group chat by number, so leave the number empty and pick the group
after the link opens. Single-user app; add the basic-auth variables before exposing it publicly.
