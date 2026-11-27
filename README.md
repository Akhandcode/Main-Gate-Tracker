# Main Gate Tracker

A MERN (MongoDB, Express, React + Vite, Node.js) web app for campus and facility security guards to log entries and exits, monitor who is currently inside, search daily logs, and verify QR visitor passes.

## Features

- **Role-Based Auth**: Guard sign-up/login and Admin access using JWT + bcrypt (`guard` and `admin` roles).
- **Gate Console**: Log visitor/vehicle entries, view everyone currently inside with live elapsed time, and mark exits in one click.
- **History & Search**: Filter logs by status, category, date range, name, phone, vehicle number, or pass code.
- **Passes & QR Lookup**: Issue One-Time or Recurring QR passes (Admin) and verify or check out passes at the gate.

## Tech Stack

- **Frontend**: React, Vite, React Router, `qrcode`
- **Backend**: Node.js, Express, Mongoose, JWT, `bcryptjs`
- **Database**: MongoDB

## Quick Start (Local)

### 1. Environment Setup

Copy `.env.example` to `backend/.env` and update `MONGO_URI` and `JWT_SECRET` if needed:

```powershell
Copy-Item .env.example backend\.env
```

### 2. Install & Seed

```bash
# Backend
cd backend
npm install
npm run seed   # Optional: creates demo accounts, sample passes, and sample logs

# Frontend
cd ../frontend
npm install
```

**Demo Accounts** (from `npm run seed`):
- **Guard**: `guard1` / `guard123`
- **Admin**: `admin` / `admin123`

### 3. Run the App

Start the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) in separate terminals:

```bash
# Terminal 1 - Backend
cd backend
npm run dev
```

```bash
# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Tests & Build

```bash
# Backend integration tests (requires MongoDB running)
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

## Deployment (Render)

- **Backend (Web Service)** — Root: `backend`, Build: `npm install`, Start: `npm start`
  - Env vars: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_ORIGIN=<frontend-url>`
- **Frontend (Static Site)** — Root: `frontend`, Build: `npm install && npm run build`, Publish: `dist`
  - Env var: `VITE_API_URL=<backend-url>`
  - Rewrite rule: `/*` → `/index.html` (`Rewrite`)

---

Developed & Maintained By: **Akhand Pratap Singh**, **Aniket Chaudhary** (CSE 11) — Full Stack Development Team, ABESEC Ghaziabad.
