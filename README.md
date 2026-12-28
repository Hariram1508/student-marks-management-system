# Student Marks Management System

A full-stack web app for managing students, recording subject scores, tracking grades and rankings, and exporting performance reports — built with **React**, **Bootstrap 5**, **Express**, **Sequelize**, and **MySQL**.

## Features

- **Dashboard (`/`)**: Live KPI summary cards (Students, Marks Recorded, Class Average, Pass Rate), Top Performers leaderboard, and Subject Averages bar chart.
- **Students (`/students`)**: Add, edit, delete, search (by name/ID/class), and filter by class.
- **Marks (`/marks`)**: Add, edit, delete, search, filter by subject, subject autocomplete, duplicate student-subject protection, and live grade preview (`A+` to `F`, Pass mark: `40`).
- **Reports (`/reports`)**: Totals, averages, grades, rank badges, Pass/Fail status, subject progress bars, sort by rank or name, **Export CSV**, and **Print Report**.

## Requirements

- Node.js 18 or newer
- MySQL 8 or newer

## Database setup

1. Start MySQL and run [`schema.sql`](./schema.sql) in your MySQL client. This creates the `studentdb` database and its `students` and `marks` tables.
2. *(Optional)* Run [`seed.sql`](./seed.sql) once to load sample students and marks for quick testing.
3. Copy `backend/.env.example` to `backend/.env`.
4. Set `DB_USER` and `DB_PASSWORD` in `backend/.env` to a MySQL account that can access `studentdb`. `DB_HOST` and `DB_PORT` can be changed if MySQL is not local.

The backend reads database credentials from environment variables and does not contain a default password.

## Run the application

In one terminal:

```powershell
cd backend
npm install
npm run dev
```

In a second terminal:

```powershell
cd frontend
npm install
npm start
```

Open the frontend URL printed by Create React App (normally `http://localhost:3000`). The backend health endpoint is `http://localhost:5000/api/health`.

If port `5000` is already in use, stop the other backend process or set a free `PORT` in `backend/.env`, then set the matching API address in `frontend/.env`:

```text
REACT_APP_API_URL=http://localhost:5001/api
```

Restart the frontend after changing its environment file.

## API Endpoints

- `GET /api/health` — Server and database connection check
- `GET /api/students` — List all students
- `GET /api/students/:id` — Get a single student by ID
- `POST /api/students` — Add a student (`name`, `className` or `class`)
- `PUT /api/students/:id` — Update a student
- `DELETE /api/students/:id` — Delete a student and their marks
- `GET /api/marks` — List all marks with student details
- `POST /api/marks` — Add a mark (`student_id`, `subject`, `marks` 0–100; rejects duplicates for the same student & subject)
- `PUT /api/marks/:id` — Update a mark
- `DELETE /api/marks/:id` — Delete a mark
- `GET /api/reports/summary` — Aggregated counts, class average, subject averages, and top performers
