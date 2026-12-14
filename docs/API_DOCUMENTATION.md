# SSCRCMS API Documentation (`/api/v1`)

All endpoints use base path `/api/v1` and return standardized JSON envelopes:

- **Success:** `{ "success": true, "message": "...", "data": { ... }, "meta?": { "page": 1, "limit": 20, "total": 0, "totalPages": 1, "hasNextPage": false, "hasPrevPage": false } }`
- **Error:** `{ "success": false, "error": { "code": "ERROR_CODE", "message": "...", "details?": [...] } }`

Authentication uses `httpOnly`, `SameSite=Lax` cookies (`accessToken`, `refreshToken`) with CSRF `Origin` validation on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`). Bearer token fallback is supported for API testing.

---

## 1. Health & Public Catalog

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service readiness, MongoDB connection state, and integration states |
| `GET` | `/api/v1/public/summary` | Public | Non-personal aggregated counts (`totalComplaints`, `resolvedComplaints`, `activeKebeles`, `activeCategories`) |
| `GET` | `/api/v1/kebeles` | Public | Active Kebeles (`Kebele 01`–`Kebele 08` in dev fixtures) |
| `GET` | `/api/v1/categories` | Public / Admin (`?includeInactive=true`) | Active complaint categories and routing guidance |
| `POST` | `/api/v1/categories` | `city_admin`, `system_admin` | Create complaint category |
| `PATCH` | `/api/v1/categories/:id` | `city_admin`, `system_admin` | Update or soft-deactivate category |

## 2. Authentication & Profile (`/api/v1/auth`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public (rate-limited) | Citizen self-registration (forces `role: citizen`) |
| `POST` | `/api/v1/auth/login` | Public (rate-limited) | Sign in with email or phone + password |
| `POST` | `/api/v1/auth/refresh` | Refresh cookie | Rotate refresh token and issue fresh cookies |
| `POST` | `/api/v1/auth/logout` | Cookie / Public | Invalidate current refresh session and clear cookies |
| `POST` | `/api/v1/auth/forgot-password` | Public (rate-limited) | Trigger password reset token via email adapter (no account enumeration) |
| `POST` | `/api/v1/auth/reset-password` | Public (rate-limited) | Reset password with valid reset token and revoke all sessions |
| `GET` | `/api/v1/auth/me` | Authenticated | Get signed-in user profile and assigned scope |
| `PATCH` | `/api/v1/auth/me` | Authenticated | Update permitted profile fields (blocks admin Kebele self-modification) |
| `POST` | `/api/v1/auth/change-password` | Authenticated | Verify current password and update password hash |

## 3. Complaints & Workflow (`/api/v1/complaints`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/complaints/track/:reference` | Public (rate-limited) | Limited non-personal status & timeline lookup by reference |
| `GET` | `/api/v1/complaints/my/summary` | `citizen` | Citizen dashboard counts, recent cases, and unread notification count |
| `GET` | `/api/v1/complaints/my` | `citizen` | Paginated list of caller's own complaints |
| `POST` | `/api/v1/complaints` | `citizen` | Submit complaint (`application/json` or `multipart/form-data` up to 5 JPEG/PNG/WEBP images) |
| `GET` | `/api/v1/complaints` | `kebele_admin`, `department_officer`, `city_admin` | Paginated complaint list strictly filtered by server-derived role/Kebele scope |
| `GET` | `/api/v1/complaints/:id` | Authenticated (scoped) | Retrieve complaint detail + timeline (internal notes stripped for citizens) |
| `GET` | `/api/v1/complaints/:id/attachments/:attachmentId` | Authenticated (scoped) | Authorized private attachment download / signed redirect |
| `PATCH` | `/api/v1/complaints/:id` | `citizen` (owner) | Update permitted fields / submit requested info when `submitted` or `needs_information` |
| `POST` | `/api/v1/complaints/:id/feedback` | `citizen` (owner) | Submit 1–5 rating and resolution confirmation (`resolved` / `closed`) |
| `POST` | `/api/v1/complaints/:id/reopen` | `citizen` (owner) | Request reopening within configured `reopenWindowDays` |
| `POST` | `/api/v1/complaints/:id/review` | `kebele_admin` (scoped), `city_admin` | Decisions: `under_review`, `accept`, `request_info`, `reject`, `duplicate`, `approve_reopen`, `decline_reopen` |
| `POST` | `/api/v1/complaints/:id/assign` | `kebele_admin` (scoped), `city_admin` | Assign to department and/or `department_officer` within scope |
| `POST` | `/api/v1/complaints/:id/status` | `kebele_admin` (scoped), `department_officer` (assigned), `city_admin` | Log progress notes, attach evidence, recommend resolution, request escalation, or resolve/close |
| `POST` | `/api/v1/complaints/:id/escalate` | `kebele_admin` (scoped) | Escalate case with reason to City Administration |

## 4. Kebele Administration (`/api/v1/kebele`) — `kebele_admin` only

- `GET /api/v1/kebele/dashboard` — Kebele-scoped totals, category/status breakdown, feedback & resolution metrics (`?from`, `?to`)
- `GET /api/v1/kebele/complaints` — Paginated Kebele queue (`status`, `priority`, `categoryId`, `search`, `sort=newest|oldest|priority`)
- `GET /api/v1/kebele/assignments` — Assignment history within Kebele scope
- `GET /api/v1/kebele/officers`, `POST /api/v1/kebele/officers`, `PATCH /api/v1/kebele/officers/:id` — Manage officers in assigned Kebele scope
- `GET /api/v1/kebele/departments`, `POST /api/v1/kebele/departments`, `PATCH /api/v1/kebele/departments/:id` — Manage Kebele departments
- `GET /api/v1/kebele/escalations` — Escalated cases originating from this Kebele
- `GET /api/v1/kebele/reports` — JSON analytics or `?format=csv` PII-free export

## 5. Department Officer (`/api/v1/officer`) — `department_officer` only

- `GET /api/v1/officer/dashboard` — Assigned case counts and recent assigned items

## 6. City Administration (`/api/v1/city`) — `city_admin` only

- `GET /api/v1/city/dashboard` — Citywide metrics + Kebele comparison table
- `GET /api/v1/city/complaints` — Citywide filtered & paginated complaints
- `GET /api/v1/city/escalations` — Citywide escalated complaints queue
- `POST /api/v1/city/escalations/:id/coordinate` — `return_to_kebele`, `assign_city_department`, `resolve`, `reject`
- `GET/POST /api/v1/city/kebeles`, `PATCH /api/v1/city/kebeles/:id` — Manage Kebeles
- `GET/POST /api/v1/city/departments`, `PATCH /api/v1/city/departments/:id` — Manage city/Kebele departments
- `GET /api/v1/city/reports` — Citywide analytics JSON or `?format=csv` PII-free export

## 7. Notifications, Users, Announcements, Audit, Settings & System

- **Notifications (`/api/v1/notifications`):** `GET /`, `PATCH /read-all`, `PATCH /:id/read` (owner-checked; mirrored in real time via Socket.IO `notification:new`).
- **Users (`/api/v1/users`, `city_admin` / `system_admin`):** `GET /`, `POST /`, `PATCH /:id/role` (blocks self-modification and restricts `system_admin` provisioning to `system_admin`).
- **Announcements (`/api/v1/announcements`):** `GET /public` (public), `GET /` (scoped), `POST /`, `PATCH /:id` (`city_admin`, `kebele_admin`).
- **Audit Logs (`/api/v1/audit-logs`):** `GET /` (`city_admin` citywide, `kebele_admin` local actors, `system_admin` non-complaint technical/config/user logs).
- **Settings (`/api/v1/settings`):** `GET /`, `PATCH /:key` (`city_admin`, `system_admin`).
- **System Operations (`/api/v1/system`):** `GET /overview` (`system_admin` — health, integration status, collection counts, technical audit logs).
