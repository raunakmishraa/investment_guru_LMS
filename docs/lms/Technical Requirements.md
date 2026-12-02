# Technical Requirements — Investment Guru LMS

## 1. Purpose and technical direction

Build a secure, maintainable Learning Management System (LMS) for Investment Guru and integrate it with the existing public website in `raunakmishraa/investment_guru_2.O`.

The current repository is a framework-free HTML/CSS/JavaScript/jQuery website. Its README states that forms are static-hosting friendly and open the visitor's email client. The LMS therefore introduces a real backend, persistent database, authentication, private file storage, payment-review workflow, email delivery and protected learning content.

### Recommended architecture

Use a modular monolith for the first release. It is simpler to deploy and operate than microservices while preserving clear boundaries between accounts, courses, enrollments, payments, notifications and learning content.

| Layer | Recommended technology | Responsibility |
|---|---|---|
| Existing public site | HTML5, CSS3, JavaScript, jQuery | Marketing pages and course discovery |
| LMS application | Django + Django REST Framework | Business logic, authentication, admin APIs |
| Database | PostgreSQL | Users, courses, enrollments, payment records, lessons and audit logs |
| Background jobs | Celery + Redis (or equivalent managed queue) | Email retries, reminders, file-processing jobs |
| File storage | Private S3-compatible object storage | Payment evidence, thumbnails and protected resources |
| Video delivery | Managed video platform with signed/private playback | Course video hosting and playback authorization |
| Web server | Nginx or managed reverse proxy | TLS termination, static assets and request routing |
| Email | SMTP or transactional email provider | Verification, payment updates and course onboarding |
| Deployment | Linux container/managed application platform | Production runtime and repeatable deployments |

Django Admin may be used for trusted internal operations, but the project should also provide a purpose-built admin dashboard for routine payment review and course management.

## 2. Application structure

Recommended repository additions:

```text
investment_guru_2.O/
├── index.html
├── trainings.html
├── enrollment.html
├── about.html
├── contact.html
├── css/
├── js/
├── images/
├── backend/
│   ├── config/
│   ├── apps/
│   │   ├── accounts/
│   │   ├── courses/
│   │   ├── enrollments/
│   │   ├── payments/
│   │   ├── learning/
│   │   ├── notifications/
│   │   └── audit/
│   ├── media/                 # local development only; never public in production
│   ├── manage.py
│   └── requirements/
├── docs/
│   └── lms/
└── README.md
```

The frontend can remain static and call a versioned API (for example, `/api/v1/`). Alternatively, the LMS application can serve its own templates. Choose one integration style and use it consistently. Do not duplicate course, price or payment rules in browser JavaScript.

## 3. Functional technical requirements

### 3.1 Identity and access
- Account registration with name, email, phone and password.
- Email verification before enrollment or access to protected learning resources.
- Secure login, logout, password reset and change-password flows.
- Role-based authorization: learner, course manager, payment reviewer and super administrator.
- Users may only read and update their own profile and enrollments.
- Staff actions must be permission-checked on the server, not merely hidden in the UI.
- Session cookies should be Secure, HttpOnly and SameSite where cookie authentication is used. Apply CSRF protection.
- Rate-limit login, registration, password reset and payment-evidence submission endpoints.

### 3.2 Courses and enrollment
- Course records support title, slug, description, syllabus, duration, category, status, cover image and pricing.
- Every purchasable course supports a delivery mode: `PHYSICAL` or `ONLINE`.
- A course may offer both modes as separate offerings/prices.
- Enrollment stores a snapshot of selected course, delivery mode and price at the time of purchase.
- Physical course operational details are private and visible only to approved enrolled learners.
- Online course modules, lessons, attachments and video playback are protected by enrollment authorization.

### 3.3 Manual payment verification
- Display configurable account/payment instructions, account holder, bank/wallet name, account number and reference instructions.
- Never hard-code live account details into HTML or JavaScript. Manage them in an admin settings interface and expose only active public instructions.
- Learner submits amount, transaction/reference number, payment date and proof file.
- Submission creates a payment record with `PENDING_REVIEW` status.
- Authorized staff can approve, reject or request additional evidence, with a required internal reason and optional learner-facing message.
- Approval activates the associated enrollment exactly once.
- Rejection does not grant access. Learner may upload corrected evidence or resubmit according to configurable policy.
- Store reviewer, timestamps, decision and audit history.
- Target review turnaround: within 24 hours. This is an operational service target, not an automatic approval or a guaranteed system event.

### 3.4 Notifications
- Send registration verification, payment-submitted receipt, payment-approved, payment-rejected/needs-information, physical-class onboarding and online-course access emails.
- Show the same important events in an in-app notification centre.
- Queue email sending and retry transient failures.
- Avoid sending duplicate approval or onboarding messages when a reviewer double-clicks or a job retries.
- Log delivery status without exposing secrets or payment evidence in logs.

### 3.5 Learning delivery
- Online learners see enrolled courses, modules, lesson progress and completion status.
- Support video, text, PDF/downloadable resource and external resource lesson types.
- Video URLs must not be exposed as permanent public links when the provider supports signed playback or domain restrictions.
- Authorize every lesson and video-playback request on the backend.
- Track lesson completion and last position where supported.
- Physical learners see class start date, venue, contact person, contact details, schedule, preparation instructions and updates after approval.

## 4. API requirements

Use versioned REST endpoints and JSON responses. Suggested resources:

| Method and path | Purpose | Access |
|---|---|---|
| POST `/api/v1/auth/register/` | Create learner account | Public |
| POST `/api/v1/auth/login/` | Authenticate | Public |
| POST `/api/v1/auth/logout/` | End session | Authenticated |
| POST `/api/v1/auth/password-reset/` | Request reset | Public |
| GET/PATCH `/api/v1/me/` | Read/update own profile | Learner |
| GET `/api/v1/courses/` | Browse published courses | Public |
| GET `/api/v1/courses/{slug}/` | Course details and offerings | Public |
| POST `/api/v1/enrollments/` | Start enrollment | Learner |
| GET `/api/v1/me/enrollments/` | Own enrollments and status | Learner |
| POST `/api/v1/enrollments/{id}/payment-evidence/` | Submit proof | Enrollment owner |
| GET `/api/v1/me/notifications/` | Notifications | Learner |
| GET `/api/v1/me/learning/` | Authorized online courses | Approved online learner |
| GET `/api/v1/lessons/{id}/` | Lesson details | Authorized learner |
| POST `/api/v1/lessons/{id}/progress/` | Update progress | Authorized learner |
| GET `/api/v1/admin/payment-reviews/` | Review queue | Payment reviewer |
| POST `/api/v1/admin/payments/{id}/decision/` | Approve/reject/request info | Payment reviewer |
| CRUD `/api/v1/admin/courses/` | Manage courses | Course manager |
| CRUD `/api/v1/admin/offerings/` | Manage mode, price and capacity | Course manager |
| PATCH `/api/v1/admin/physical-sessions/{id}/` | Set class logistics | Course manager |

Use pagination, filtering, consistent validation errors, request IDs and appropriate HTTP status codes. Validate ownership and permissions for every object identifier to prevent IDOR vulnerabilities.

## 5. File upload and video requirements

- Allow only configured image/PDF formats for payment evidence; set a conservative maximum size (initial suggestion: 5–10 MB).
- Validate actual file signatures/MIME type, not only filename extensions.
- Generate random storage keys; do not use user-supplied filenames as storage paths.
- Store evidence in a private bucket and serve it through short-lived authorized links.
- Malware-scan uploads where infrastructure permits.
- Record file size, MIME type, checksum, uploader and creation time.
- Do not store video binaries in the application database.
- Prefer a managed video provider supporting private assets, signed playback tokens, adaptive bitrate and captions.
- Provide captions/transcripts where possible and avoid autoplay with sound.

## 6. Security, privacy and compliance

- Enforce HTTPS in all environments beyond local development.
- Use Django password hashing; never store plaintext passwords or payment credentials.
- Keep secrets in environment variables or a secret manager, never in Git.
- Configure allowed hosts, CORS allowlist, CSRF trusted origins and secure cookies.
- Apply least-privilege database and storage credentials.
- Protect against CSRF, XSS, SQL injection, brute force, insecure direct object references and unsafe file uploads.
- Record immutable or append-only audit events for payment decisions, role changes and course access changes.
- Define retention and deletion policies for payment statements and account data.
- Publish Terms, Privacy Policy, refund/cancellation policy and payment verification expectations.
- Have local counsel/accounting review applicable Nepal privacy, electronic transaction, tax and consumer requirements before launch. This document is a technical plan, not legal advice.

## 7. Quality attributes and non-functional requirements

| Area | Initial target |
|---|---|
| Availability | 99.5% monthly target for the first production phase, subject to hosting |
| Performance | Typical API reads under 500 ms at the 95th percentile under expected load |
| Accessibility | WCAG 2.2 AA as the design target |
| Responsive design | Mobile-first; support 360 px and wider screens |
| Browser support | Current Chrome, Edge, Firefox and Safari |
| Reliability | Database backups, tested restore procedure and queued email retries |
| Observability | Structured logs, error monitoring, health checks and uptime alerts |
| Maintainability | Automated tests, migrations, API documentation and environment-specific settings |
| Localization | Store timestamps in UTC; display in Asia/Kathmandu; prepare for future Nepali/English content |

## 8. Testing requirements

- Unit tests for payment transitions, permissions, pricing snapshots and enrollment activation.
- API integration tests for registration, evidence upload, review and content authorization.
- Negative tests proving pending/rejected learners cannot access course content or private class details.
- Tests for duplicate review requests and notification retries.
- Upload validation, file access and malware-handling tests.
- Responsive and accessibility checks for public, learner and admin interfaces.
- Load tests for login, course browsing and lesson playback authorization.
- Backup restoration and deployment rollback exercises.

## 9. Deployment environments

Maintain separate local, staging and production environments. Each must have separate database credentials, storage buckets, email credentials and allowed origins. Use migrations during deployment, collect static assets, run automated checks, and verify health endpoints before routing production traffic.

## 10. Acceptance criteria

The technical implementation is ready for launch when a learner can register and verify email, choose a course mode, submit payment evidence, see the pending state, receive a decision email, and—only after approval—access the correct physical or online benefits. Staff decisions must be auditable, and no private file or lesson may be accessible by changing an ID or URL.


## 11. Confirmed implementation decisions

The owner has confirmed the following choices for the initial implementation:
- Backend: Django with Django REST Framework.
- Database: PostgreSQL.
- Video: managed private video hosting with signed playback; select the provider before implementing provider-specific APIs.
- Deployment: separate LMS subdomain, provisionally `learn.investmentguru.com.np`; final hostname and DNS ownership must be confirmed.
- Public website: retain the existing HTML/CSS/JavaScript design and deploy it independently. Add only clear links/CTAs to the LMS; do not redesign the marketing pages as part of the foundation.
- Integration: versioned API between the public site and the LMS. The LMS owns course, pricing, enrollment and payment business rules.

## 12. Foundation implementation status

The initial Django scaffold is committed under `backend/` and includes environment-driven settings, PostgreSQL Docker Compose for local development, a custom email-based user model, learner/staff role field, starter registration/login/token refresh/logout/profile endpoints, a database-aware health endpoint and app boundaries for courses, enrollments, payments, learning, notifications and audit. The public website has not been visually redesigned.

This is a foundation scaffold, not a production-ready LMS. Email verification delivery, password reset, course and offering models, payment evidence storage/review, physical class data, managed video provider integration, production secret/storage setup and frontend portals remain subsequent phases. Confirm the final subdomain, video provider and payment/email providers before production configuration.
