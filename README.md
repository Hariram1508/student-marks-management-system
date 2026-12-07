# Student Marks Management System

A React app for managing students and marks, backed by an Express API and MySQL database.

## Requirements

- Node.js 18 or newer
- MySQL 8 or newer

## Database setup

1. Start MySQL and run [`schema.sql`](./schema.sql) in your MySQL client. This creates the `studentdb` database and its tables if they do not already exist.
2. Copy `backend/.env.example` to `backend/.env`.
3. Set `DB_USER` and `DB_PASSWORD` in `backend/.env` to a MySQL account that can access `studentdb`. `DB_HOST` and `DB_PORT` can be changed if MySQL is not local.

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

If port 5000 is already in use, stop the other backend process or set a free `PORT` in `backend/.env`, then set the matching API address in `frontend/.env`:

```text
REACT_APP_API_URL=http://localhost:5001/api
```

Restart the frontend after changing its environment file. Do not terminate an unknown process just to free the port; it may already be the running backend.
