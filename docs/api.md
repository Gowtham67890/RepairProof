# RepairProof REST API Reference

Base URL: `http://localhost:5000/api`

All protected routes require header:
`Authorization: Bearer <jwt_token>`

## Authentication (`/api/auth`)
- `POST /auth/register` — Register `customer` or `provider`. Returns `{ token, user }`.
- `POST /auth/login` — Authenticate with `{ email, password }`. Returns `{ token, user }`.
- `GET /auth/me` — Return current authenticated user profile.
- `POST /auth/logout` — Stateless logout confirmation.

## User Settings (`/api/users`)
- `PATCH /users/profile` — Update `{ name, phone, businessName, address }`.
- `PATCH /users/password` — Change password with `{ currentPassword, newPassword }`.

## Dashboard (`/api/dashboard`)
- `GET /dashboard/stats` — Role-scoped KPI metrics, recent jobs, pending quotations, and recent activities.

## Repair Jobs (`/api/jobs`)
- `POST /jobs` *(Provider)* — Create job, generate `RP-XXXX-XXXX` tracking code, log `job_created`, notify customer.
- `GET /jobs` — List role-scoped jobs with optional `?status=&priority=&search=&page=&limit=`.
- `GET /jobs/:id` — Fetch job, visible quotations, and activity history.
- `PATCH /jobs/:id` *(Provider)* — Update customer/equipment/diagnostic details.
- `PATCH /jobs/:id/status` *(Provider)* — Update status (`received`, `diagnosing`, `awaiting_approval`, `approved`, `in_repair`, `testing`, `completed`, `cancelled`) and optional note.
- `GET /jobs/:id/history` — Fetch chronological `ActivityLog` entries.

## Quotations (`/api/quotations`)
- `POST /quotations` *(Provider)* — Create quotation with `serviceItems` and `spareParts`, auto-calculate totals, optionally `sendImmediately: true`.
- `GET /quotations` — List quotations (customers never see `draft` quotes).
- `GET /quotations/:id` — Get single quotation.
- `PATCH /quotations/:id` *(Provider)* — Edit `draft` or `sent` quotation (blocked once `approved`, `rejected`, or `superseded`).
- `POST /quotations/:id/send` *(Provider)* — Send draft quotation for customer approval.
- `POST /quotations/:id/decision` — Approve or reject quotation with tracking code authorization.

## Public Tracking & Approval (`/api/tracking`)
- `GET /tracking/:trackingCode` — Publicly lookup sanitized repair job, sent/decided quotations, and activity timeline.
- `POST /tracking/:trackingCode/decision` — Submit `{ quotationId, decision, customerEmail, customerComment }` (`customerEmail` optional when logged in as matching customer).

## Notifications (`/api/notifications`)
- `GET /notifications` — List up to 50 latest notifications and `unreadCount`.
- `PATCH /notifications/:id/read` — Mark single notification as read.
- `PATCH /notifications/read-all` — Mark all notifications as read.
