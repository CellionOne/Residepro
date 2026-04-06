# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Project: ResidePro — Hostel Investment Platform

A full-stack bed-space investment registry, occupancy tracker, revenue/expense engine, and investor reporting platform for university-linked accommodation investments. **NOT a student allocation system.**

### Roles
Super Admin, University Admin, Property Manager, Finance Officer, Investor, Auditor

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React 19 + Vite 7, shadcn/ui, Tailwind CSS v4
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Replit Auth (OpenID Connect / PKCE via `openid-client`; sessions stored in PostgreSQL `sessions` table)
- **HTTP client**: react-query + orval-generated hooks

## Project Structure

```
artifacts/
  api-server/         — Express 5 backend (port 8080), 17 route files
  hostel-platform/    — React+Vite frontend (port 25754), all 17 admin pages
  mockup-sandbox/     — Component preview server (canvas tooling)
lib/
  db/                 — Drizzle schema (15 tables: +sessions) + seed script
  api-spec/           — OpenAPI spec (openapi.yaml) — source of truth
  api-client-react/   — Orval-generated React Query hooks
  api-zod/            — Orval-generated Zod schemas
  replit-auth-web/    — React useAuth() hook (calls GET /api/auth/user)
```

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/db run seed` — seed development data
- `pnpm --filter @workspace/api-server run dev` — run API server locally
- `pnpm --filter @workspace/api-client-react exec tsc -p tsconfig.json` — rebuild API client declarations (needed when api.ts changes)

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Database Schema (16 tables)

- `residences`, `floors`, `rooms`, `bed_spaces` — physical inventory
- `investors`, `ownership_records` — investment ledger
- `investor_registrations` — KYC application tracking (status: pending/verified/rejected); indexed on replit_user_id
- `offerings` — bed space sale offerings
- `offering_applications` — EOI (Expression of Interest) applications (status: pending/approved/paid/rejected); indexed on offering_id, investor_id
- `occupancy_snapshots`, `occupancy_import_batches` — occupancy tracking
- `revenue_records`, `expense_records` — financial engine
- `financial_periods` — period management
- `investor_statements` — per-investor distribution statements
- `notices`, `audit_logs` — comms & audit trail

## Investor Marketplace & KYC API

- `GET /api/public/offerings` — public offering teasers (no auth, for landing page)
- `POST /api/uploads/kyc-id` — multipart upload for KYC identity documents; returns `{ url: "/objects/..." }`
- `POST /api/investor/register` — submit KYC registration (any authenticated user)
- `GET /api/investor/me/registration` — check KYC application status (any authenticated user)
- `GET /api/investor/offerings` — full offering list with per-plan pricing (investor role + KYC)
- `GET /api/investor/offerings/my-applications` — investor's own EOI list
- `POST /api/investor/offerings/:id/apply` — submit EOI; body: {paymentPlan, bedsRequested, notes?}
- `GET /api/offerings/:id/applications` — list EOIs for an offering (admin roles)
- `PUT /api/offerings/applications/:id` — update EOI status (admin roles)
- `GET /api/marketplace/offerings` — list open offerings (investor role + verified KYC only, includes residence details)
- `GET /api/marketplace/offerings/:id` — single open offering detail (404 for closed/non-existent)
- `GET /api/kyc/applications` — admin KYC review queue (admin roles)
- `PATCH /api/kyc/applications/:id` — approve/reject KYC with notes (admin roles; kycNotes required on reject)

### KYC Simulation Design Note

KYC verification in this milestone is **admin-driven**: admins review submissions at `/kyc-applications`
and approve/reject manually. There is no automatic time-delayed approval. This is the intentional design
for the MVP — all KYC decisions are human-reviewed. Legacy investors created manually (before self-service
KYC existed) are "grandfathered" and pass the KYC gate regardless of registration row existence.

## Seed Data

- 2 residences: Nile House, Cedar Hall (each: 3 floors, 10 rooms, 6 beds = 180 beds total)
- 60 rooms, 360 bed spaces (beds A-D occupied, E-F vacant = 67% occupancy)
- 5 investors with ownership records
- Financial periods: 2023/2024 (closed), 2024/2025 (active)
- Revenue, expense, investor statement, notice, and audit log records

## Frontend Pages (25 pages)

Admin pages use `AdminLayout` (sidebar + main content):
- `/dashboard` — summary KPIs + charts (admin roles)
- `/residences` — list + create/edit (admin)
- `/residences/:id` — detail with floor/room/bed inventory (admin + auditor)
- `/rooms` — list with residence filter (admin)
- `/bed-spaces` — list with status/edit (admin)
- `/investors` — list + CRUD (admin)
- `/investors/:id` — portfolio detail with ownership + statements (admin)
- `/offerings` — list + CRUD (admin)
- `/ownership` — ownership ledger + record purchase (admin)
- `/occupancy` — snapshots + CSV import (admin)
- `/revenue` — records + CSV import (finance roles)
- `/expenses` — records with approval workflow (finance + property manager)
- `/periods` — financial periods + summary sheet (finance roles)
- `/statements` — investor statements + generate (finance roles)
- `/reports` — 7 report types with CSV export (admin + auditor)
- `/notices` — notice board with CRUD (admin)
- `/audit` — audit log viewer (super_admin + auditor)
- `/settings` — account info + platform version (all roles)
- `/kyc-applications` — KYC review queue + approve/reject workflow (admin)
- `/offering-applications` — EOI applications viewer; select offering from dropdown to review/approve/reject applications (admin)

Investor pages use `InvestorLayout`:
- `/investor/dashboard` — investor portal with portfolio + statements (investor role)
- `/investor/portfolio` — ownership records detail (investor role)
- `/investor/statements` — income statements (investor role)
- `/investor/register` — multi-step KYC registration with GCS file upload (investor role)
- `/investor/offerings` — investment marketplace with full pricing, payment plan simulator, EOI modal, and own applications list (investor role)
- `/investor/marketplace` — open investment offerings marketplace with search (investor role)
- `/investor/marketplace/:id` — offering detail with interactive financial return simulator (investor role)

## Auth: Replit Auth (OIDC)

- Login flow: `GET /api/login` → Replit OIDC → `GET /api/callback` → sets session cookie → redirect
- Logout: `GET /api/logout` → clears session → Replit end-session URL
- Session: stored in PostgreSQL `sessions` table; TTL 7 days; `req.user` populated by `authMiddleware`
- `useAuth()` hook from `@workspace/replit-auth-web` calls `GET /api/auth/user` (cookie-based)
- `AuthUser` fields: `id` (Replit sub), `email`, `firstName`, `lastName`, `profileImageUrl`, `role`
- Roles stored in `users.role` DB column (default `"investor"`); admin must set role after first login

## Frontend RBAC

`RoleGuard` component in `App.tsx` checks `user.role` from `useAuth()` against `allowedRoles`.
Supported roles: `super_admin`, `university_admin`, `property_manager`, `finance_officer`, `investor`, `auditor`.

## Key Implementation Notes

- **Sessions table**: `sessions` table in DB (PK: `sid varchar(255)`, `data jsonb`, `expiresAt timestamptz`)
- **Numeric columns**: `numeric` DB columns returned as strings — parse with `parseFloat()` before JSON
- **Express 5**: async handlers need `Promise<void>`, early returns need `return;` after `res.json()`
- **Room equivalent**: `bedSpacesOwned / 6` (bedsPerRoom default)
- **Ownership share %**: `bedSpacesOwned / totalSaleableBedSpaces`
- **Currency**: GHS X,XXX.XX format
- **CSS**: Google Fonts `@import url(...)` must be FIRST line in index.css (before Tailwind imports)
- **OpenAPI title**: Must remain "Api" (orval config depends on it)
- **After regenerating API**: Run `pnpm --filter @workspace/api-client-react exec tsc -p tsconfig.json` to rebuild `.d.ts` files
