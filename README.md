# Insurance Management Platform — Backend (+ minimal frontend to demo it)

A fully working backend for the Insurance Management Platform described in the project docs,
plus a minimal HTML/CSS/JS frontend so you can exercise every module in a browser.

**Verified before packaging:** server boot, admin login, customer self-registration, policy
creation/listing, claim submission, premium recording, the reports summary endpoint, and static
frontend delivery (`index.html`, `dashboard.html`, `app.js`, `style.css`) all tested end-to-end
against a running instance with no errors in the server log.

## Why this isn't Express + Prisma + PostgreSQL

The original tech stack called for Express, Prisma, PostgreSQL, JWT, bcrypt, and Multer.
This was built in a sandboxed environment with **no internet access**, so none of those
packages could be installed. Instead, everything is implemented with **zero external
dependencies**, using only Node's built-in modules:

| Original plan | What's actually running here |
|---|---|
| Express.js | Hand-rolled router (`src/router.js`) on Node's `http` module |
| PostgreSQL + Prisma | JSON file datastore (`data/db.json`) via `src/db.js` — same entity shapes as the PRD's tables |
| JWT (`jsonwebtoken`) | Real HS256 JWT format, hand-signed/verified with `crypto` (`src/utils/auth.js`) |
| bcrypt | `crypto.scrypt` password hashing, same security goal |
| Multer | A small multipart/form-data parser (`src/utils/bodyParser.js`) |

The **API surface, roles, and business logic are unchanged** from the PRD — only the
underlying implementation differs. Swapping the datastore for real PostgreSQL/Prisma later
just means rewriting `src/db.js` — the controllers already treat it as a simple data-access
layer.

## Run it

```bash
cd server
node server.js
```

No `npm install` needed — there are no dependencies (Node 18+).

- **App URL (frontend):** `http://localhost:4000`
- **API base URL (backend):** `http://localhost:4000/api`

Open `http://localhost:4000` in a browser for the frontend (login/register → dashboard). To use
the API directly (Postman, curl, another app, etc.), point requests at the API base URL above —
see the [API reference](#api-reference-base-path-api) below for every endpoint and the
[Using the API directly](#using-the-api-directly) section for an auth walkthrough.

**Default admin account** (auto-seeded on first run):
- Email: `admin@insure.com`
- Password: `admin123`

From the Admin dashboard's **Staff** tab you can create Agent accounts. Anyone can self-register
as a Customer from the login page.

## What's implemented

All 6 modules from the PRD, with role-based access enforced on every protected endpoint
(not just hidden in the UI):

- **Auth** — register (customer self-signup), admin-created staff accounts, login, JWT sessions
- **Customer Management** — register, search, edit, view history (policies/claims/payments/documents)
- **Policy Management** — create, list, renew, cancel, auto-computed active/expired status
- **Claim Management** — submit → verify → approve/reject, full status history
- **Premium Tracking** — record payments, schedule due premiums, overdue detection, mark-paid
- **Document Management** — real multipart file upload (type/size validated), download
- **Reports Dashboard** — active/expired/cancelled policy counts, claim stats, premium collected, monthly collection breakdown

## API reference (base path `/api`)

| Module | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/staff` (admin) |
| Customers | `POST /customers`, `GET /customers`, `GET /customers/:id`, `PUT /customers/:id`, `GET /customers/:id/history` |
| Policies | `POST /policies`, `GET /policies`, `GET /policies/:id`, `PUT /policies/:id/renew`, `PUT /policies/:id/cancel` |
| Claims | `POST /claims`, `GET /claims`, `GET /claims/:id`, `PUT /claims/:id/verify`, `PUT /claims/:id/decision` |
| Premiums | `POST /premiums`, `POST /premiums/schedule`, `GET /premiums`, `GET /premiums/overdue`, `PUT /premiums/:id/mark-paid` |
| Documents | `POST /documents` (multipart), `GET /documents`, `GET /documents/:id/download` |
| Reports | `GET /reports/summary` (admin/agent) |

All endpoints except `/auth/register` and `/auth/login` require `Authorization: Bearer <token>`.

## Using the API directly

API name / base URL: **`http://localhost:4000/api`** (swap the host once you deploy elsewhere).

1. **Log in to get a token:**
   ```bash
   curl -X POST http://localhost:4000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@insure.com","password":"admin123"}'
   ```
   Response includes `data.token` — a JWT valid for 8 hours.

2. **Call any other endpoint with that token:**
   ```bash
   curl http://localhost:4000/api/reports/summary \
     -H "Authorization: Bearer <token from step 1>"
   ```

3. **Example: create a policy** (`policyType`, not `type`; all five fields required):
   ```bash
   curl -X POST http://localhost:4000/api/policies \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer <token>" \
     -d '{"customerId":1,"policyType":"Health","premiumAmount":5000,"startDate":"2026-01-01","endDate":"2027-01-01"}'
   ```

   Field names to match per module: claims use `policyId`, `claimAmount`, `reason`; premiums use
   `policyId`, `amount`, optional `paidDate`. See the controller in `server/src/controllers/` for
   the exact shape of any endpoint if you're integrating against it.

## Folder structure

```
insurance-management-platform/
├── server/
│   ├── server.js              # entry point, seeds default admin
│   ├── src/
│   │   ├── app.js             # HTTP server, static file serving, body parsing
│   │   ├── router.js          # minimal Express-like router
│   │   ├── db.js              # JSON file datastore
│   │   ├── utils/              # auth (JWT+hashing), body/multipart parsing, responses
│   │   ├── middlewares/        # requireAuth, requireRole
│   │   ├── controllers/        # one per module
│   │   └── routes/index.js     # all route registrations
│   ├── data/db.json           # auto-created on first run
│   └── uploads/                # uploaded documents land here
├── public/                     # minimal HTML/CSS/JS frontend
│   ├── index.html              # login / register
│   ├── dashboard.html          # role-aware dashboard shell
│   ├── dashboard.js
│   ├── app.js
│   └── style.css
└── docs/
    ├── prd.md
    └── project-structure.md
```

## Known simplifications (demo-grade, flagged honestly)

- Single-process JSON file storage — fine for a demo, not for concurrent production traffic.
- No refresh tokens — access token expires after 8 hours, requiring re-login.
- No rate limiting or CSRF protection.
- Uploaded files are stored on local disk, not cloud storage.
