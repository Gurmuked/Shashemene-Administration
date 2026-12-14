# Shashemene Smart Citizen Reporting and Complaint Management System (SSCRCMS)

A full-stack civic web application enabling Shashemene residents to report public-service issues, route cases through Kebele administrations (`Kebele 01`–`Kebele 08` in development fixtures) and Shashemene City Administration, and track complaint resolution transparently.

## Architecture

- **Frontend (`frontend/`)**: React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Backend (`server/`)**: Node.js, Express 5, MongoDB + Mongoose, Zod validation, Helmet, CORS, Rate Limiting, Socket.IO
- **Documentation (`docs/`)**: SRS, API documentation, and database design (built incrementally across phases)

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm run install:all
   ```
2. **Configure environment variables:**
   Copy `.env.example` values into `server/.env` (and optionally `frontend/.env`), keeping secrets private and never committing `.env` files.
3. **Ensure MongoDB is running:**
   Default URI: `mongodb://127.0.0.1:27017/shashemene_citizen_reporting`
4. **Run development servers (API + Frontend):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - API Health Check: `http://localhost:5000/api/v1/health`

## Quality & Verification Commands

- `npm run lint` — Run ESLint across `server/` and `frontend/`
- `npm test` — Run backend (Vitest + Supertest) and frontend (Vitest + React Testing Library) test suites
- `npm run build` — Build production frontend bundle

## Implementation Roadmap

- **Phase 1 (Complete):** Repository structure, `.gitignore`, `.env.example`, Express app + health endpoint + centralized error handling & Zod validation, Tailwind civic shell, i18n wrapper (`en` + `om`/`am` scaffold), and Public portal pages.
- **Phase 2 (Next):** 12 MongoDB/Mongoose models, indexes, pagination, auth & JWT cookie sessions, RBAC + Kebele scope middleware, dev seed data (`Kebele 01`–`Kebele 08`), and isolation tests.
- **Phase 3–7:** Citizen portal, Kebele & Officer workflows, City & System Admin portals, Leaflet/Socket.IO/Recharts integrations, and full E2E verification.
