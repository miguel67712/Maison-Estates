# Maison Estates

> A full-stack real estate marketplace — built with React, TypeScript, Tailwind CSS, Node.js, Express and MySQL.

---

## Overview

Maison Estates is a production-ready property listing platform that supports buying, selling and renting real estate. It implements role-based access control (customer, agent, owner, admin), admin-moderated listings, inquiry management, booking requests, favorites, transaction tracking and a full audit log.

---

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 18 · TypeScript · Tailwind CSS v3 · Vite |
| Backend   | Node.js · Express · TypeScript          |
| Database  | MySQL 8                                 |
| Auth      | JWT access tokens + refresh token rotation |
| Storage   | Local disk (multer) — swap for S3 in prod |

---

## Project Structure

```
maison-estates/
├── backend/                 Node.js/Express API
│   ├── src/
│   │   ├── index.ts         Entry point
│   │   ├── lib/             db.ts · jwt.ts · dbInit.ts
│   │   ├── middleware/      auth.ts · audit.ts
│   │   └── routes/         auth.ts · properties.ts · other.ts
│   ├── schema.sql           Full MySQL schema
│   ├── .env.example         Environment variable template
│   └── package.json
│
└── frontend/                React SPA
    ├── src/
    │   ├── api/             Axios client with auto-refresh
    │   ├── components/      Layout · PropertyCard · PropertyForm
    │   ├── context/         AuthContext
    │   ├── pages/           All pages (Home, Properties, Admin…)
    │   ├── types/           TypeScript interfaces
    │   └── lib/             Utility helpers
    ├── public/favicon.svg
    └── package.json
```

---

## Quick Start

See **How_to_Run.docx** for the full illustrated setup guide.

### Prerequisites

- Node.js ≥ 18
- MySQL 8 running locally
- npm ≥ 9

### 1 — Backend

```bash
cd backend
cp .env.example .env           # edit DB_*, JWT_SECRET, ADMIN_EMAIL
npm install
npm run db:init                # creates DB + tables from schema.sql
npm run dev                    # API on http://localhost:4000
```

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev                    # UI on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Environment Variables (backend/.env)

| Variable          | Description                                       |
|-------------------|---------------------------------------------------|
| `PORT`            | API port (default 4000)                          |
| `DB_HOST`         | MySQL host                                        |
| `DB_PORT`         | MySQL port (default 3306)                        |
| `DB_USER`         | MySQL username                                    |
| `DB_PASSWORD`     | MySQL password                                    |
| `DB_NAME`         | Database name (`maison_estates`)                 |
| `JWT_SECRET`      | 64-char random hex — **never commit this**       |
| `JWT_REFRESH_SECRET` | 64-char random hex for refresh tokens         |
| `JWT_EXPIRES_IN`  | Access token TTL (default `15m`)                 |
| `FRONTEND_URL`    | CORS origin (default `http://localhost:5173`)    |
| `ADMIN_EMAIL`     | Email that auto-receives admin role on register  |
| `MAX_FILE_SIZE_MB`| Max image upload size (default 5)                |

Generate secure secrets:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## API Endpoints

### Auth
| Method | Path                           | Access  |
|--------|--------------------------------|---------|
| POST   | `/api/auth/register`           | Public  |
| POST   | `/api/auth/login`              | Public  |
| POST   | `/api/auth/refresh`            | Public  |
| POST   | `/api/auth/logout`             | Public  |
| POST   | `/api/auth/forgot-password`    | Public  |
| POST   | `/api/auth/reset-password`     | Public  |
| GET    | `/api/auth/me`                 | Auth    |
| PATCH  | `/api/auth/me`                 | Auth    |
| POST   | `/api/auth/change-password`    | Auth    |

### Properties
| Method | Path                              | Access            |
|--------|-----------------------------------|-------------------|
| GET    | `/api/properties`                 | Public            |
| GET    | `/api/properties/:id`             | Public            |
| POST   | `/api/properties`                 | Auth              |
| PATCH  | `/api/properties/:id`             | Owner / Admin     |
| DELETE | `/api/properties/:id`             | Owner / Admin     |
| POST   | `/api/properties/:id/images`      | Owner / Admin     |
| DELETE | `/api/properties/:id/images/:imgId` | Owner / Admin   |
| PATCH  | `/api/properties/:id/status`      | Owner / Admin     |

### Other
| Method | Path                              | Access  |
|--------|-----------------------------------|---------|
| POST   | `/api/inquiries`                  | Public  |
| GET    | `/api/inquiries/received`         | Auth    |
| GET    | `/api/inquiries/sent`             | Auth    |
| PATCH  | `/api/inquiries/:id/status`       | Auth    |
| GET    | `/api/favorites`                  | Auth    |
| POST   | `/api/favorites/:id`              | Auth    |
| GET    | `/api/favorites/:id/check`        | Auth    |
| POST   | `/api/bookings`                   | Auth    |
| GET    | `/api/bookings/mine`              | Auth    |
| GET    | `/api/bookings/received`          | Auth    |
| PATCH  | `/api/bookings/:id/status`        | Auth    |
| GET    | `/api/transactions/mine`          | Auth    |
| GET    | `/api/admin/stats`                | Admin   |
| GET    | `/api/admin/users`                | Admin   |
| PATCH  | `/api/admin/users/:id`            | Admin   |
| PATCH  | `/api/admin/properties/:id/status`| Admin   |
| DELETE | `/api/admin/properties/:id`       | Admin   |
| GET    | `/api/admin/audit-log`            | Admin   |

---

## User Roles

| Role       | Capabilities                                                        |
|------------|---------------------------------------------------------------------|
| `customer` | Browse listings, save favorites, send inquiries, request bookings  |
| `agent`    | All customer rights + list and manage properties                   |
| `owner`    | All agent rights + mark properties as sold/rented                 |
| `admin`    | All rights + approve/reject listings, manage users, view audit log |

---

## Security Features

- **JWT rotation** — refresh tokens are single-use; rotated on every refresh
- **Constant-time login** — prevents timing attacks and user enumeration
- **Bcrypt** password hashing (cost factor 12)
- **Helmet.js** security headers on all responses
- **Rate limiting** — 300 req/15min globally; 20 req/15min on auth routes
- **CORS** locked to `FRONTEND_URL`
- **Input validation** via express-validator on every route
- **Role-based access** — enforced server-side on every protected route
- **Audit log** — every login, property change and admin action is recorded with IP
- **Refresh token revocation** on logout and password change

---

## Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong random `JWT_SECRET` and `JWT_REFRESH_SECRET`
- [ ] Point `FRONTEND_URL` to your domain
- [ ] Configure MySQL with a dedicated user (not root)
- [ ] Serve uploads via CDN / S3 instead of local disk
- [ ] Add HTTPS (nginx reverse proxy or cloud load balancer)
- [ ] Set up log rotation for Morgan logs

---

## License

MIT © Maison Estates
