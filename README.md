# RepairProof — Transparent Repair Job & Quotation Approval Platform

RepairProof is a full-stack SaaS web application built for repair service providers and customers to manage repair jobs, generate itemized repair quotations, track real-time repair progress, and authorize repair costs securely using unique tracking codes.

---

## Problem Statement

Traditional repair workflows often suffer from opaque pricing, verbal or scattered approval messages, unclear repair progress, and disputes over unauthorized work or spare-part charges. RepairProof solves this by creating a verifiable, timestamped bridge between service centers and customers:

- Every repair job gets a cryptographically unpredictable tracking code (`RP-XXXX-XXXX`).
- Service providers build itemized quotations separating labor/service costs, spare-part quantities/unit prices, and taxes.
- Customers inspect repair status and itemized quotations independently and approve or reject estimates with recorded authorization timestamps.
- Both parties share an immutable repair audit trail and real-time in-app notifications.

---

## Key Features

### Authentication & Security
- Role-based registration & login (`customer` and `provider`)
- Password hashing using `bcryptjs` (12 salt rounds)
- Stateless JWT authentication with protected routes & RBAC middleware
- Input validation (`express-validator`), Helmet security headers, CORS restrictions, and rate limiting
- Masked customer PII on public tracking responses; zero secret exposure

### Dashboards
- **Service Provider Dashboard**: Total jobs, pending jobs, completed jobs, pending quotations, approved quotations, approved revenue volume, repair queue filters, and recent activity feed
- **Customer Dashboard**: Linked repair jobs, pending quotation approval banners, status filters, and live activity timeline

### Repair Job Management
- Multi-section intake form (customer info, equipment specs, serial number, accessories, reported problem, priority, target date)
- Automatic unique tracking code generation (`RP-XXXX-XXXX`)
- Automatic linking to customer accounts matching email
- Live status progression (`received` -> `diagnosing` -> `awaiting_approval` -> `approved` -> `in_repair` -> `testing` -> `completed` / `cancelled`)

### Quotation Management
- Create itemized quotations with dynamic service cost rows and spare-part rows (`quantity * unitCost`)
- Automatic server-side & client-side calculation of subtotals, tax, and grand total
- Save as `draft`, edit before approval, or `send` to customer (automatically supersedes older pending quotes)
- Prevents post-approval or post-rejection edits

### Public Customer Tracking & Secure Approval
- Standalone `/track/:code` portal accessible without provider dashboard access
- Interactive repair progress stepper, itemized quotation inspection, and full repair history
- Dedicated `/approve/:code` portal verifying customer identity (authenticated matching customer account OR matching customer email + tracking code)
- Prevents providers from approving their own quotations and blocks duplicate approvals/rejections
- Records exact `decidedAt` timestamps and optional customer comments

### Notifications & Audit History
- In-app notifications for new repair jobs, new/updated quotations, approvals, rejections, and status updates
- Complete `ActivityLog` timeline for every job

---

## Technology Stack

- **Frontend**: React 18, Vite, React Router DOM, Tailwind CSS, Axios, Lucide React
- **Backend**: Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`, Helmet, CORS, Express Rate Limit
- **Database**: MongoDB Atlas with Mongoose ODM
- **Testing**: Jest, Supertest, `mongodb-memory-server`

---

## Architecture

See [docs/architecture.md](docs/architecture.md) for the system data-flow overview.

```
[ React + Vite Client (5173) ]
             |
        Axios + JWT
             |
[ Express REST API (5000) ]  --> Helmet, CORS, Rate Limiter, RBAC, Validators
             |
       Mongoose ODM
             |
[ MongoDB Atlas Cluster ]    --> users, repairjobs, quotations, notifications, activitylogs
```

---

## Folder Structure

```
repairproof/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── utils/
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/
├── docs/
│   ├── api.md
│   └── architecture.md
├── screenshots/
├── .gitignore
└── README.md
```

---

## Installation Instructions

### Prerequisites
- Node.js 18+ (tested with Node v26 / npm 11)
- MongoDB Atlas cluster (or local MongoDB instance)

### 1. Install Backend Dependencies
```bash
cd server
npm install
```

### 2. Install Frontend Dependencies
```bash
cd client
npm install
```

---

## Environment Configuration

Create `server/.env` from `server/.env.example`:

```bash
cp server/.env.example server/.env
```

Edit `server/.env` locally with your real values (never commit `server/.env`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/repairproof?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

---

## Database Setup (MongoDB Atlas)

1. Log in to MongoDB Atlas and create a free M0 cluster (or select an existing cluster).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, whitelist your local IP address (or `0.0.0.0/0` for development testing).
4. Copy the Node.js driver connection string into `MONGODB_URI` inside `server/.env`.
5. Mongoose automatically creates collections and indexes on startup (`users`, `repairjobs`, `quotations`, `notifications`, `activitylogs`).

---

## How to Run the Application

Open two terminals from the project root:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend Client (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

Vite proxies `/api/*` requests directly to `http://localhost:5000`.

---

## API Documentation

Full endpoint reference is available in [docs/api.md](docs/api.md). Summary of endpoint groups:

- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Users**: `PATCH /api/users/profile`, `PATCH /api/users/password`
- **Dashboard**: `GET /api/dashboard/stats`
- **Repair Jobs**: `POST /api/jobs`, `GET /api/jobs`, `GET /api/jobs/:id`, `PATCH /api/jobs/:id`, `PATCH /api/jobs/:id/status`, `GET /api/jobs/:id/history`
- **Quotations**: `POST /api/quotations`, `GET /api/quotations`, `GET /api/quotations/:id`, `PATCH /api/quotations/:id`, `POST /api/quotations/:id/send`, `POST /api/quotations/:id/decision`
- **Public Tracking & Approval**: `GET /api/tracking/:trackingCode`, `POST /api/tracking/:trackingCode/decision`
- **Notifications**: `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`

---

## Testing Instructions

Run the automated Jest + Supertest integration suite inside `server/`:

```bash
cd server
npm test
```

The test suite uses `mongodb-memory-server` to run isolated, deterministic tests covering authentication, password hashing, RBAC, job lifecycle, quotation cost calculations, tracking-code sanitization, quotation approval/rejection, duplicate-decision prevention, dashboard metrics, and notifications.

Build the frontend production bundle to verify zero compilation errors:

```bash
cd client
npm run build
```

---

## Screenshots

Place application screenshots in `screenshots/` after launching locally:

- `screenshots/landing-page.png` — Landing page & instant tracking code lookup
- `screenshots/provider-dashboard.png` — Service provider KPI dashboard & repair queue
- `screenshots/quotation-builder.png` — Itemized service & spare-part quotation builder
- `screenshots/tracking-portal.png` — Public customer tracking stepper & repair history
- `screenshots/customer-approval.png` — Timestamped quotation approval receipt
