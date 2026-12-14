# RepairProof System Architecture

## 1. Overview
RepairProof is a full-stack SaaS platform connecting repair service providers and customers with transparent job tracking, itemized quotations, and cryptographically unpredictable tracking-code approval workflows.

## 2. System Components
- **Client (`client/`)**: React + Vite SPA styled with Tailwind CSS. Communicates with the backend REST API over `/api/*` using Axios with JWT Bearer token interceptors.
- **Server (`server/`)**: Node.js + Express REST API secured with Helmet, CORS, rate limiting, express-validator, bcryptjs password hashing, and JWT RBAC middleware.
- **Database (MongoDB Atlas / Mongoose)**: Five core collections (`users`, `repairjobs`, `quotations`, `notifications`, `activitylogs`) with relational ObjectId references and compound indexes.

## 3. Core Data Flows
1. **Job Intake**: Service provider creates a repair job -> backend generates a unique `RP-XXXX-XXXX` tracking code -> auto-links customer account if email exists -> writes `job_created` ActivityLog -> emits `job_created` Notification.
2. **Quotation Lifecycle**: Provider builds itemized service + spare-part quotation -> Mongoose pre-validate/save hook computes subtotals, tax, and total -> Provider sends quotation -> job transitions to `awaiting_approval` -> `quotation_sent` Notification & ActivityLog created.
3. **Customer Tracking & Approval**: Customer enters `RP-XXXX-XXXX` on `/track` -> views sanitized progress & timeline -> reviews itemized quotation on `/approve/:code` -> approves or rejects with authorization check (logged-in matching customer OR matching customer email + tracking code) -> quotation locks permanently with `decidedAt` timestamp -> job status updates -> provider notified.
