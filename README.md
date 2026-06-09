# Invoice App

Production-ready invoice management API built with Express 5, TypeScript, and MongoDB.

## Stack

- **Backend:** Express 5, Mongoose, Zod, JWT auth with refresh token rotation
- **Frontend:** (not yet built)

## Prerequisites

- Node.js 20+ (Active LTS recommended)
- MongoDB running locally or MongoDB Atlas

## Backend setup

```bash
cd backend
cp .env.example .env
# Edit .env — set JWT secrets and MONGODB_URI
npm install
npm run dev
```

Generate JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Generate encryption key:

```bash
openssl rand -hex 32
```

The API runs at `http://localhost:5001` (port 5000 is often taken on macOS by AirPlay — use `PORT` in `.env` to change).

## API overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Liveness check |
| GET | `/ready` | Readiness (DB connected) |
| POST | `/api/v1/auth/register` | Create account |
| POST | `/api/v1/auth/login` | Login (sets refresh cookie) |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| POST | `/api/v1/auth/logout` | Logout |
| GET | `/api/v1/users/me` | Current user profile |
| PATCH | `/api/v1/users/me` | Update profile |
| GET | `/api/v1/users/me/export` | GDPR data export |
| DELETE | `/api/v1/users/me` | Soft-delete account |
| CRUD | `/api/v1/clients` | Manage clients |
| CRUD | `/api/v1/invoices` | Manage invoices |
| GET | `/api/v1/invoices/stats` | Invoice summary by status |
| PATCH | `/api/v1/invoices/:id/status` | Mark sent / paid / cancelled |

All monetary amounts are stored in **cents** (e.g. `$10.50` → `1050`).

## Invoice statuses

`draft` → `sent` → `paid` | `overdue` | `cancelled`

A daily cron job marks `sent` invoices past their due date as `overdue`.

## Scripts

```bash
npm run dev        # Development with hot reload
npm run build      # Compile TypeScript
npm run start      # Run compiled output
npm run typecheck  # Type check without emit
```

## Postman

Import `backend/postman/collection.json` and `backend/postman/environment.json`.

## Security

- JWT access tokens (15 min) in `Authorization` header
- Refresh tokens (7 days) in `HttpOnly` cookie with rotation
- Helmet, CORS allowlist, rate limiting, mongo sanitize
- Ownership checks on all resources (404, not 403)
