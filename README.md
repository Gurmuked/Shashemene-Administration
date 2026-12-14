# Shashemene Smart Citizen Reporting and Complaint Management System (SSCRCMS)

A full-stack civic web platform connecting Shashemene residents, Kebele administrations (`Kebele 01`–`Kebele 08` in dev fixtures), municipal department officers, and Shashemene City Administration.

## Technology Stack

- **Frontend (`frontend/`):** React 19, Vite 8, Tailwind CSS v4, React Router, Lucide Icons, Leaflet + OpenStreetMap, Recharts, Socket.IO Client
- **Backend (`server/`):** Node.js, Express 5, MongoDB + Mongoose 9, Zod validation, `bcryptjs`, JWT (`httpOnly` cookies), Helmet, CORS, Rate Limiting, Multer, Cloudinary adapter (with private local storage fallback), Socket.IO
- **Testing:** Vitest, Supertest, React Testing Library, Playwright (Microsoft Edge E2E)

---

## Quick Start

### 1. Install Dependencies

```bash
npm run install:all
```

### 2. Configure Environment Variables

Copy [.env.example](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/.env.example) values into `server/.env` (and `frontend/.env` if overriding `VITE_API_BASE_URL`). Never commit `.env` files or real secrets.

### 3. Seed Development Fixtures (`Kebele 01`–`Kebele 08`)

Ensure MongoDB is running (`mongodb://127.0.0.1:27017/shashemene_citizen_reporting`), then run:

```bash
npm run seed
```

Sample development accounts created (default password `DevPass123!` unless `DEV_SEED_PASSWORD` is set; marked `isSampleFixture: true`):

| Role | Email | Scope |
| :--- | :--- | :--- |
| Citizen | `citizen.k01@sscrcms.local` | Kebele 01 |
| Citizen | `citizen.k02@sscrcms.local` | Kebele 02 |
| Kebele Admin | `kebele01.admin@sscrcms.local` | Kebele 01 |
| Kebele Admin | `kebele02.admin@sscrcms.local` | Kebele 02 |
| Department Officer | `officer.roads@sscrcms.local` | Kebele 01 |
| City Admin | `city.admin@sscrcms.local` | Citywide |
| System Admin | `system.admin@sscrcms.local` | Technical config / least-privilege |

### 4. Run Locally

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- API Health Check: `http://localhost:5000/api/v1/health`

---

## Verification Commands

- `npm run lint` — ESLint across `server/` and `frontend/`
- `npm test` — Backend unit/integration/security tests (`server/`) + frontend component tests (`frontend/`)
- `npm run test:e2e` — Playwright multi-role browser end-to-end tests (`e2e/sscrcms.spec.js`)
- `npm run build` — Production Vite bundle

---

## Documentation

- [API Documentation](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/docs/API_DOCUMENTATION.md)
- [Database Design](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/docs/DATABASE_DESIGN.md)
- [Deployment & Operations Guide](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/docs/DEPLOYMENT_AND_OPERATIONS.md)
- [SRS Requirements Traceability (`FR-001`–`FR-030`)](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/docs/REQUIREMENTS_TRACEABILITY.md)
