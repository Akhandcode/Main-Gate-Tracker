 # Main Gate Tracker

A full-stack MERN (MongoDB, Express, React + Vite, Node.js) application built for campus and facility security guards to log visitor/vehicle entries and exits quickly, track everyone currently inside, search daily logs, and verify pre-approved QR passes.

## Project Structure

```
Main-gate-tracker/
├── .env.example
├── README.md
├── backend/
│   ├── package.json
│   ├── seed.js
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   └── routes/
│   └── tests/api.test.js
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        ├── context/AuthContext.jsx
        ├── pages/
        └── utils/formatters.js
```

## Prerequisites

- Node.js 18+ (tested with Node 22)
- MongoDB running locally (e.g., `mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

## Local Setup

### 1. Configure Environment Variables

Copy the example environment file into `backend/.env`:

```bash
cp .env.example backend/.env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example backend\.env
```

Update `MONGO_URI` and `JWT_SECRET` in `backend/.env` if needed.

### 2. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 3. Seed Demo Data (Optional)

Ensure MongoDB is running, then seed a default admin, guard, sample passes, and sample gate logs:

```bash
cd backend
npm run seed
```

Demo accounts created by `seed.js`:
- **Guard**: `guard1` / `guard123`
- **Admin**: `admin` / `admin123`

### 4. Run Backend and Frontend

Start the backend API (`http://localhost:5000`):

```bash
cd backend
npm run dev
```

In a separate terminal, start the frontend Vite dev server (`http://localhost:5173`):

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:5000`.

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new guard account and set `httpOnly` JWT cookie (`gate_token`)
- `POST /api/auth/login` — Authenticate user and set `httpOnly` JWT cookie (`gate_token`)
- `POST /api/auth/logout` — Clear session cookie
- `GET /api/auth/me` — Return currently authenticated user
- `GET /api/auth/users` — List users (`admin` only)
- `POST /api/auth/users` — Create a guard or admin user (`admin` only)

### Gate Logs
- `GET /api/logs` — Filter by `status` (`Inside`, `Exited`, `All`), `category`, `from`, `to`, `q`
- `GET /api/logs/stats` — Daily counts (`totalEntriesToday`, `currentlyInside`, `exitedToday`)
- `POST /api/logs` — Create a new gate entry (links and validates `passCode` if provided)
- `PATCH /api/logs/:id/exit` — Record exit time and set status to `Exited`

### Passes & QR Lookup
- `GET /api/passes` — List passes (with optional `q` search)
- `GET /api/passes/:code` — Lookup by `passCode` or `qrToken` (`GATEPASS:...`), returns validity and active inside log if checked in
- `POST /api/passes` — Create a One-Time or Recurring pass (`admin` only)
- `PATCH /api/passes/:id/toggle` — Activate or revoke a pass (`admin` only)

## Running Tests & Build Verification

```bash
# Backend API Integration tests (requires local MongoDB running)
cd backend
npm test

# Frontend production build
cd frontend
npm run build
```

## Deploying Frontend & Backend Separately

When deploying the `frontend/` (e.g., Vercel or Netlify) separately from the `backend/` (e.g., Render or Railway), Vite's local `/api` dev proxy is not used in production:

1. **Backend environment variables**:
   - `NODE_ENV=production`
   - `MONGO_URI=<your MongoDB Atlas connection string>`
   - `JWT_SECRET=<long random secret>`
   - `CLIENT_ORIGIN=<your deployed frontend URL, e.g. https://main-gate-tracker.vercel.app>`
2. **Frontend environment variable** (set before `npm run build`):
   - `VITE_API_URL=<your deployed backend URL, e.g. https://main-gate-api.onrender.com>`

