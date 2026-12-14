# Deployment & Operations Guide (SRS §15 & §16)

## 1. Environments & Secret Management

- Maintain separate **development**, **staging**, and **production** environments.
- Never commit `.env`, `server/.env`, `frontend/.env`, or `server/uploads/`. Use [.env.example](file:///D:/web%20practise/Shashemene-Web/Shashemene-Administration/.env.example) as the placeholder reference.
- In production (`NODE_ENV=production`), `server/src/config/env.js` refuses to boot unless strong `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` values are explicitly provided.
- Set `COOKIE_SECURE=true` and serve both frontend and backend over **HTTPS**.

## 2. Suggested Production Hosting

| Component | Target | Configuration Notes |
| :--- | :--- | :--- |
| Frontend (`frontend/`) | Vercel / Netlify / Static CDN | Build with `npm run build` (`dist/`); set `VITE_API_BASE_URL=https://api.yourdomain.tld/api/v1` |
| Backend (`server/`) | Render / VPS / Managed Node.js | Run `npm start` (`node src/server.js`); configure `CLIENT_URL`, `MONGODB_URI`, secrets, and reverse-proxy HTTPS |
| Database | MongoDB Atlas or managed MongoDB | Restrict IP allowlist, use least-privilege database user, and enable automated daily snapshots + restore testing |
| Image Evidence Storage | Cloudinary (`type: authenticated`) | Set `UPLOAD_DRIVER=cloudinary`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |

## 3. Database Backups & Restore Testing

- Configure automated daily backups on MongoDB Atlas (`mongodump` / snapshot schedule) with retention matching official municipal data policy.
- Periodically test restoring a snapshot into staging and verify `GET /api/v1/health` and sample record integrity before launch.

## 4. Credential Rotation & Compromised Session Revocation

1. **Rotating JWT Secrets:**
   - Replace `ACCESS_TOKEN_SECRET` and/or `REFRESH_TOKEN_SECRET` in hosting secret manager and restart the API service.
   - Rotating `REFRESH_TOKEN_SECRET` immediately invalidates all outstanding refresh sessions across all users.
2. **Revoking a Specific Compromised User Account:**
   - Deactivate the user via City/System Admin (`PATCH /api/v1/users/:id/role` with `{ "isActive": false }`) — `authenticate` rejects inactive users immediately on their next API call.
   - Triggering password reset (`POST /api/v1/auth/reset-password`) automatically clears `refreshTokenHashes: []` on that user document.
3. **Rotating Storage / Provider Keys:**
   - Rotate Cloudinary API keys or Email/SMS API credentials in hosting secret settings and redeploy without touching source code.

## 5. Pre-Production Stakeholder Confirmation Checklist (SRS §16.1)

Before switching from development fixtures (`isSampleFixture: true`) to live municipal operations:

- [ ] Replace `Kebele 01`–`Kebele 08` sample fixtures with verified official Shashemene Kebele names, codes, and boundaries (if used).
- [ ] Confirm official departments, external utility referral procedures, and category routing rules.
- [ ] Define official SLA response/resolution deadlines before setting `slaTargetsConfigured = true`.
- [ ] Confirm official public support contacts, emergency hotline disclaimer numbers, branding, and retention policy.
- [ ] Configure Cloudinary, Email, and SMS credentials if external notifications and cloud object storage are enabled.
