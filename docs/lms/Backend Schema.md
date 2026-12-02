# Backend Schema — Investment Guru LMS

## 1. Data model principles

Use PostgreSQL with Django ORM. Normalize operational entities, use foreign keys and explicit status choices, and retain immutable snapshots for financial/enrollment facts. Store timestamps in UTC and display them in the Asia/Kathmandu timezone.

Do not store passwords, raw card data or bank login credentials. Payment evidence is stored in private object storage; the database stores metadata and a private storage key only.

## 2. Entity relationship overview

```text
User 1---* Enrollment *---1 CourseOffering *---1 Course
 |              |                 |
 |              |                 +---0..1 PhysicalSession
 |              |
 |              +---* PaymentSubmission 1---* PaymentEvidence
 |              |
 |              +---* EnrollmentEvent
 |
 +---* Notification
 +---* LessonProgress

Course 1---* CourseModule 1---* Lesson
CourseOffering 1---* Enrollment
Lesson 1---* LessonProgress

User (reviewer) 1---* PaymentDecision
User (actor) 1---* AuditLog
PaymentMethodSetting 1---* PaymentInstructionVersion (optional history)
```

## 3. Core tables

### 3.1 User (Django custom user)
Use a custom user model from the start, preferably email as the login identifier.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| email | EmailField | Unique, normalized |
| first_name | varchar(100) | Required |
| last_name | varchar(100) | Required |
| phone | varchar(30) | Required; validate format without assuming one country |
| password | Django password hash | Never plaintext |
| is_email_verified | boolean | Default false |
| is_active | boolean | Django account state |
| date_joined | timestamp | Server-generated |
| updated_at | timestamp | Auto-updated |

Use Django Groups/Permissions or a StaffRole mapping for staff roles. Learner status should not be represented by granting staff permissions.

### 3.2 StaffRole
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| user_id | FK User | Unique per user/role |
| role | enum | `ADMIN`, `PAYMENT_REVIEWER`, `COURSE_MANAGER` |
| granted_by_id | FK User | Nullable for bootstrap |
| granted_at | timestamp | Server-generated |
| is_active | boolean | Revocable |

### 3.3 Course
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| title | varchar(200) | Required |
| slug | varchar(220) | Unique |
| short_description | varchar(500) | Required |
| description | text | Rich text sanitized |
| learning_outcomes | JSONB | Structured list |
| prerequisites | text | Nullable |
| duration_label | varchar(100) | e.g. “8 weeks” |
| cover_image_key | varchar(500) | Private/public policy defined |
| status | enum | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| created_by_id | FK User | Audit |
| created_at, updated_at | timestamp | Server-generated |

### 3.4 CourseOffering
Represents a purchasable delivery option for a course.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| course_id | FK Course | Required |
| mode | enum | `PHYSICAL`, `ONLINE` |
| title | varchar(200) | Optional label/batch name |
| currency | char(3) | Default `NPR`; ISO code |
| price_minor | bigint | Integer minor units or agreed currency precision; non-negative |
| enrollment_open_at | timestamp | Nullable |
| enrollment_close_at | timestamp | Nullable |
| capacity | integer | Nullable for unlimited |
| status | enum | `DRAFT`, `OPEN`, `FULL`, `CLOSED`, `ARCHIVED` |
| created_at, updated_at | timestamp | Server-generated |

If multiple physical batches or online cohorts exist, model them as separate offerings rather than overloading a course row.

### 3.5 PhysicalSession
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| offering_id | OneToOne/FK CourseOffering | Must reference a physical offering |
| start_at | timestamp | Nullable until scheduled |
| end_at | timestamp | Nullable |
| venue_name | varchar(200) | Nullable until set |
| address | text | Nullable until set |
| map_url | URLField | Optional, validated |
| schedule_text | text | Optional |
| contact_name | varchar(150) | Optional |
| contact_phone | varchar(30) | Optional |
| contact_email | EmailField | Optional |
| preparation_notes | text | Optional |
| updated_by_id | FK User | Audit |
| updated_at | timestamp | Auto-updated |

Do not expose this record publicly. Return it only to an approved active enrollment for the matching physical offering.

### 3.6 Enrollment
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| enrollment_number | varchar(30) | Unique, non-sequential opaque reference preferred |
| learner_id | FK User | Required |
| offering_id | FK CourseOffering | Required |
| course_title_snapshot | varchar(200) | Immutable purchase snapshot |
| mode_snapshot | enum | `PHYSICAL` or `ONLINE` |
| amount_due_minor | bigint | Immutable snapshot |
| currency | char(3) | Immutable snapshot |
| status | enum | See lifecycle below |
| submitted_at | timestamp | Nullable |
| activated_at | timestamp | Nullable |
| completed_at | timestamp | Nullable |
| cancelled_at | timestamp | Nullable |
| created_at, updated_at | timestamp | Server-generated |

Suggested enrollment states: `DRAFT`, `AWAITING_PAYMENT`, `PENDING_REVIEW`, `NEEDS_INFORMATION`, `APPROVED`, `ACTIVE`, `COMPLETED`, `CANCELLED`, `EXPIRED`.

### 3.7 PaymentSubmission
One enrollment may have multiple attempts/submissions to preserve resubmission history.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| enrollment_id | FK Enrollment | Required |
| submitted_by_id | FK User | Must be enrollment owner |
| amount_paid_minor | bigint | Positive |
| currency | char(3) | Must match accepted payment currency |
| transaction_reference | varchar(150) | Indexed; not globally unique unless business policy confirms |
| payment_date | date | Required |
| payment_method_label | varchar(100) | Snapshot of selected instructions |
| learner_note | text | Optional |
| status | enum | `PENDING_REVIEW`, `NEEDS_INFORMATION`, `APPROVED`, `REJECTED`, `SUPERSEDED` |
| submitted_at | timestamp | Server-generated |
| reviewed_at | timestamp | Nullable |
| reviewer_id | FK User | Nullable |
| created_at, updated_at | timestamp | Server-generated |

A database constraint or transactional service must ensure that no more than one active pending submission exists per enrollment, unless the workflow explicitly supports concurrent evidence.

### 3.8 PaymentEvidence
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| payment_submission_id | FK PaymentSubmission | Required |
| storage_key | varchar(500) | Private object key |
| original_filename | varchar(255) | Sanitized display only |
| mime_type | varchar(100) | Verified |
| size_bytes | bigint | Positive and bounded |
| checksum_sha256 | char(64) | Integrity check |
| uploaded_by_id | FK User | Required |
| uploaded_at | timestamp | Server-generated |

### 3.9 PaymentDecision
Append-only record for each reviewer decision.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| payment_submission_id | FK PaymentSubmission | Required |
| reviewer_id | FK User | Required |
| decision | enum | `APPROVE`, `REJECT`, `REQUEST_INFORMATION` |
| internal_reason | text | Required for audit |
| learner_message | text | Required for reject/request-info |
| decided_at | timestamp | Server-generated |

Never overwrite a prior decision; create a new record if a later authorized correction is required.

### 3.10 CourseModule
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| course_id | FK Course | Required |
| title | varchar(200) | Required |
| description | text | Optional |
| position | integer | Ordered within course |
| is_published | boolean | Default false |

### 3.11 Lesson
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| module_id | FK CourseModule | Required |
| title | varchar(200) | Required |
| lesson_type | enum | `VIDEO`, `TEXT`, `PDF`, `RESOURCE` |
| body | sanitized text/JSONB | For text lesson |
| video_asset_id | varchar(200) | Provider asset ID, not public permanent URL |
| resource_storage_key | varchar(500) | Private object key |
| duration_seconds | integer | Nullable |
| position | integer | Ordered within module |
| is_preview | boolean | Public preview only if explicitly enabled |
| is_published | boolean | Default false |
| created_at, updated_at | timestamp | Server-generated |

### 3.12 LessonProgress
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| learner_id | FK User | Required |
| lesson_id | FK Lesson | Required |
| completed | boolean | Default false |
| last_position_seconds | integer | Non-negative |
| completed_at | timestamp | Nullable |
| updated_at | timestamp | Auto-updated |

Unique constraint: `(learner_id, lesson_id)`. Validate the learner has an active online enrollment for the lesson's course before read/write.

### 3.13 Notification
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| user_id | FK User | Required |
| type | varchar(80) | e.g. `PAYMENT_APPROVED` |
| title | varchar(200) | Required |
| message | text | Required |
| related_object_type | varchar(80) | Optional |
| related_object_id | UUID | Optional |
| read_at | timestamp | Nullable |
| email_status | enum | `NOT_QUEUED`, `QUEUED`, `SENT`, `FAILED` |
| idempotency_key | varchar(200) | Unique when present |
| created_at | timestamp | Server-generated |

### 3.14 PaymentInstruction
Versioned payment instructions configured by admin.

| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| provider_name | varchar(120) | Required |
| account_holder | varchar(200) | Required |
| account_identifier | encrypted/masked varchar | Protect at rest where practical |
| bank_or_wallet_name | varchar(150) | Required |
| instructions | text | Required |
| qr_storage_key | varchar(500) | Optional |
| currency | char(3) | Default NPR |
| is_active | boolean | Only intended active instructions shown |
| version | integer | Increment on change |
| updated_by_id | FK User | Audit |
| updated_at | timestamp | Server-generated |

Snapshot the relevant instruction label/version on the payment submission so old submissions remain explainable after settings change.

### 3.15 AuditLog
| Field | Type | Rules |
|---|---|---|
| id | UUID | Primary key |
| actor_id | FK User | Nullable for system action |
| action | varchar(100) | Required |
| object_type | varchar(100) | Required |
| object_id | varchar(100) | Required |
| before_data | JSONB | Redacted |
| after_data | JSONB | Redacted |
| ip_address | inet | Optional; apply privacy policy |
| request_id | varchar(100) | Optional |
| created_at | timestamp | Server-generated |

Never log passwords, session tokens, full payment evidence or unnecessary personal data.

## 4. Status lifecycle and transitions

### Payment submission lifecycle

```text
                 +----------------------+
                 |   PENDING_REVIEW     |
                 +----------+-----------+
                            |
             +--------------+--------------+
             |              |              |
          APPROVE         REJECT      REQUEST_INFO
             |              |              |
             v              v              v
         APPROVED        REJECTED     NEEDS_INFORMATION
                                           |
                                  learner resubmits evidence
                                           |
                                           v
                                    PENDING_REVIEW
```

An approved submission should not be silently changed to rejected. Any correction must use an explicit audited reversal/adjustment process.

### Enrollment lifecycle
- Created: `DRAFT`.
- Checkout confirmed: `AWAITING_PAYMENT`.
- Evidence submitted: `PENDING_REVIEW`.
- More proof requested: `NEEDS_INFORMATION`.
- Payment accepted: `APPROVED`.
- Business eligibility/capacity checks pass: `ACTIVE`.
- Course finished: `COMPLETED`.
- Cancelled/expired according to policy: `CANCELLED` / `EXPIRED`.

For MVP, approval may activate immediately if capacity and operational checks pass. Keep payment status and enrollment status distinct so future waitlists/refunds do not corrupt payment history.

## 5. Integrity constraints and indexes

- Unique normalized user email.
- Unique course slug and enrollment number.
- Unique lesson progress per learner/lesson.
- Index enrollment by learner, offering and status.
- Index payment submission by status and submitted time for review queue.
- Index transaction reference for duplicate detection.
- Index notifications by user and created time.
- Check amounts are non-negative/positive as appropriate.
- Validate mode matches the offering and physical-session relation.
- Validate course/lesson published state before granting access.
- Use database transactions and row locking for payment decisions and enrollment activation.
- Use idempotency keys for decision and notification processing.

## 6. Django implementation notes

- Create the custom User model before the first migration.
- Use TextChoices for enums and explicit model/service validation.
- Put business transitions in service functions (e.g. `approve_payment()`), not scattered view code.
- In approval service: authorize reviewer, lock submission/enrollment rows, validate current status, append decision, update payment/enrollment states, create notifications/outbox event and commit atomically.
- Send emails after commit through a background worker; use an outbox/idempotency pattern to avoid lost or duplicated notifications.
- Use object-level permission checks for evidence, physical-session and lesson endpoints.
- Keep storage objects private and generate short-lived links only after authorization.

## 7. Data retention and privacy

Define retention periods with the business before launch. Payment evidence may need to be retained for accounting/dispute purposes, while unnecessary identity and access data should not be retained indefinitely. Support account deactivation and data export/deletion workflows consistent with legal and accounting obligations.
