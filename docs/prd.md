# Product Requirements Document (PRD)
## Insurance Management Platform

**Version:** 1.0
**Status:** Draft — Pending Approval
**Type:** Full-Stack Web Application (Internship-grade, enterprise-style)

---

## 1. Overview

The Insurance Management Platform is a centralized, role-based web application that digitizes
insurance operations — customer onboarding, policy issuance, premium tracking, claims
processing, document management, and business reporting — replacing manual/paper-based
workflows with a secure, auditable system.

## 2. Problem Statement

Traditional insurance workflows rely on manual paperwork, slow approval cycles, and scattered
records, making it hard to track policies, verify documents, and process claims efficiently. This
platform automates that lifecycle end-to-end.

## 3. Goals & Objectives

- Provide a single system for customers, agents, and admins to manage the full insurance lifecycle.
- Implement secure role-based authentication and authorization.
- Support the complete policy lifecycle: create → active → renew/cancel → expire.
- Support the complete claim lifecycle: submit → verify → approve/reject.
- Track premium payments and flag overdue accounts.
- Provide reporting dashboards for business insight.
- Handle secure document upload/download (identity + policy docs).

## 4. Out of Scope (v1)

- Real payment gateway integration (premium payments will be recorded, not processed live, unless specified later).
- Real SMS delivery (mock only, per bonus features).
- OCR, multi-language support, dark mode — bonus/stretch only, not core v1.

## 5. User Roles & Permissions

| Role | Key Permissions |
|---|---|
| **Administrator** | Manage employees & customers, create policies, assign claims, generate reports, manage system settings |
| **Insurance Agent** | Register customers, create policies, verify documents, review/approve/reject claims, update policy info |
| **Customer** | Register/login, view own policies, download documents, pay premiums, upload claim documents, submit & track claims |

Access control must be enforced both on the frontend (route guarding) and backend (middleware on every protected endpoint) — never trust frontend-only restriction.

## 6. Functional Requirements (by Module)

### 6.1 Authentication & Authorization
- Register/login with email + password (bcrypt hashed).
- JWT-based session auth (access token; refresh token optional for v1).
- Role-based route protection (admin / agent / customer).

### 6.2 Customer Management
- Register, view, edit, search customers.
- View customer history (policies, claims, payments).

### 6.3 Policy Management
- Create, view, renew, cancel policies.
- Track policy status (active/expired/cancelled).
- Policy expiry notifications (in-app at minimum; email as stretch).

### 6.4 Claim Management
- Submit claims (linked to a policy) with supporting documents.
- Agent verification workflow.
- Approve/reject with status + reason tracking.
- Claim history per customer/policy.

### 6.5 Premium Tracking
- Record premium payments against a policy.
- Track payment status (paid/pending/overdue).
- Due-date tracking and overdue alerts.
- Payment history view.

### 6.6 Document Management
- Upload identity + policy documents (Multer, file-type/size validated).
- Download/view uploaded files.
- Documents linked to customer records.

### 6.7 Reports Dashboard (Admin-focused)
- Active vs. expired policies.
- Claim statistics (approved/rejected/pending).
- Premium collection totals.
- Customer growth over time.
- Monthly business summary.
- Charts via Chart.js; export to PDF (PDFKit) as stretch goal.

## 7. Non-Functional Requirements

- **Security:** hashed passwords, JWT auth, input validation (Zod/Express Validator), file upload restrictions, SQL injection protection via Prisma parameterized queries.
- **Validation:** all forms validated client-side and server-side.
- **Performance:** paginated list views (customers, policies, claims) — no unbounded queries.
- **Usability:** responsive design (desktop + mobile).
- **Reliability:** proper error handling and meaningful API error responses.
- **Maintainability:** modular REST API structure, consistent naming conventions.

## 8. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js + Tailwind CSS |
| Backend | Node.js + Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | JWT + bcrypt |
| File Upload | Multer |
| Validation | Zod / Express Validator |
| Charts | Chart.js |
| PDF Generation | PDFKit |
| API Testing | Postman |
| Version Control | Git & GitHub |
| Hosting | Backend: Render/Railway · Frontend: Vercel |

## 9. Data Model (Core Entities)

- **Users** — id, name, email, password, role
- **Customers** — id, name, dob, phone, address, email
- **Policies** — id, customer_id, policy_type, policy_number, premium_amount, start_date, end_date, status
- **Claims** — id, policy_id, claim_amount, reason, status, submission_date
- **PremiumPayments** — id, policy_id, payment_date, amount, payment_status
- **Documents** — id, customer_id, file_name, file_path, uploaded_at

> Note: relationships (FKs) will be formalized in the Prisma schema before build starts — e.g. Users↔Customers link, Policies→Claims (1:many), Policies→PremiumPayments (1:many), Customers→Documents (1:many).

## 10. Key Use Cases

1. Customer Registration
2. Policy Creation (by agent)
3. Premium Payment recording & tracking
4. Claim Submission (by customer, with documents)
5. Claim Verification (by agent)
6. Claim Approval/Rejection
7. Report Generation (by admin)

## 11. Success Criteria (v1 "Done")

- All 6 core modules functional end-to-end (Customer, Policy, Claim, Premium, Document, Reports).
- Role-based auth enforced on frontend + backend.
- Full claim lifecycle demonstrable: submit → verify → approve/reject.
- Dashboard renders live data via Chart.js.
- Deployed: backend on Render/Railway, frontend on Vercel.

## 12. Stretch Goals (Post-v1)

- Email notifications for due premiums
- Mock SMS reminders
- QR code policy verification
- OCR document extraction
- Advanced admin analytics filters
- Multi-language support
- Dark mode
- PDF/Excel report export
- Audit logs for policy/claim changes

## 13. Open Questions (to confirm before build)

- Real payment gateway (Stripe/Razorpay) or record-only premium payments for v1?
- Single combined login for all roles, or separate portals?
- File storage: local disk (Multer default) or cloud (S3-compatible) — matters for deployment on Render?
- Do we need email delivery (e.g. Nodemailer) for expiry/overdue alerts in v1, or in-app only?
