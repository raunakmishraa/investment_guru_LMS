# Project Requirements — Investment Guru LMS

## 1. Project overview

### Project name
Investment Guru Learning Management System (IG LMS)

### Vision
Turn the existing Investment Guru website into a complete course-discovery, enrollment, manual-payment-verification and learning platform. The system should make it easy for prospective learners to select physical or online training, pay using the organization's provided account details, submit proof, and receive the correct course experience after staff verification.

### Business context
The existing repository contains a public marketing website and a training catalogue/enrollment page. It is currently static and does not provide persistent accounts, real enrollment records, payment review, gated video lessons or a learner dashboard. The LMS adds those capabilities while retaining the existing brand, content and public website wherever practical.

## 2. Goals and measurable outcomes

1. Let learners create and manage their own accounts online.
2. Let learners discover courses and select physical or online delivery.
3. Make payment instructions and upload of payment evidence clear and traceable.
4. Give staff a manageable queue for manual verification.
5. Keep learners informed throughout the verification process.
6. Automatically grant the correct access only after an authorized approval.
7. Give physical learners reliable access to class logistics by email and profile.
8. Give online learners protected access to course modules, lessons and videos.
9. Give administrators control over courses, prices, payment instructions, users, content and class logistics.
10. Establish a foundation for future quizzes, certificates, live sessions and online payments without requiring them in the first release.

## 3. User groups and roles

| Role | Description | Main permissions |
|---|---|---|
| Visitor | Unauthenticated website visitor | Browse public pages and published courses |
| Learner | Registered student/customer | Manage own profile, enroll, upload proof, view own statuses and approved learning/class details |
| Payment reviewer | Staff member responsible for bank/wallet verification | View assigned payment evidence and approve, reject or request more information |
| Course manager | Staff member responsible for course operations | Manage courses, offerings, curriculum and physical class details |
| Administrator | Trusted system operator | Manage staff roles, settings, all records and audit history |

A person may hold more than one staff role, but permissions should be explicit and auditable.

## 4. Scope

### 4.1 Included in the first release (MVP)

**Public website**
- Retain existing home, about, services, trainings and contact pages.
- Add clear Sign In, Create Account and My Learning entry points.
- Make course cards show delivery modes, price, duration and enrollment CTA.
- Link existing enrollment journey to the backend.

**Accounts**
- Registration, email verification, login/logout and password reset.
- Learner profile with name, email, phone and basic account settings.
- Profile dashboard showing enrollment and payment status.

**Course catalogue**
- Published/unpublished courses.
- Course description, syllabus, duration, prerequisites, cover image and learning outcomes.
- Separate physical and online offerings, with distinct prices and capacity where required.
- Course availability and enrollment window.

**Enrollment and payment**
- Select course and delivery mode.
- Confirm learner details and price.
- Show admin-configured bank/account/payment instructions.
- Capture transaction reference, paid amount, payment date and evidence upload.
- Show submission confirmation and pending review state.
- Staff payment queue with evidence preview/download, learner/course context and decision history.
- Approve, reject or request additional information with a message.
- Learner can correct and resubmit when permitted.

**After approval**
- Physical: show class start date, location, schedule, contact person, contact details, preparation notes and any required instructions in profile; send an onboarding email.
- Online: send verification/access email and unlock enrolled course content in My Learning.
- Maintain access status and enrollment history.

**Online learning**
- Course outline, modules and lessons.
- Video lessons, text lessons and PDF/resource links.
- Lesson completion/progress tracking.
- Access checks on every protected lesson and playback request.

**Administration**
- Dashboard metrics: new registrations, pending reviews, approved enrollments, rejected submissions and active learners.
- Course, offering, module, lesson and physical-session management.
- Account/payment instruction settings.
- Search, filters and audit trail.

### 4.2 Out of scope for MVP (future phases)
- Automated bank statement reconciliation or payment gateway callbacks.
- Automatic payment approval.
- Live video conferencing built into the platform.
- Real-time chat/community forums.
- Complex quiz/exam engine, grading and question bank.
- Certificates with public verification.
- Subscription billing, installments, recurring payments and refunds automation.
- Native Android/iOS applications.
- Affiliate/referral commission engine.
- AI tutoring or AI-generated investment recommendations.

## 5. Business rules

1. A learner must have an account to enroll.
2. A verified email is required before submitting a payment proof or accessing private course features.
3. Each enrollment selects exactly one course offering and delivery mode.
4. Course and price details are copied into the enrollment as a purchase snapshot; later price changes do not rewrite prior enrollments.
5. Payment proof submission creates a pending review record. It does not grant access.
6. Only authorized payment reviewers/admins may make payment decisions.
7. Every decision must record reviewer, timestamp and reason.
8. Approval activates the related enrollment once. Repeated requests must not duplicate access or onboarding emails.
9. Rejection leaves access locked and tells the learner what to do next.
10. A request for more information keeps the enrollment unapproved and allows a corrected submission.
11. Online course content is accessible only when the enrollment is approved, active and for the online offering.
12. Physical logistics are visible only to the approved learner for the relevant physical offering.
13. Course managers may update future class logistics; learners should see the latest version and receive an update notification for material changes.
14. Payment review is targeted within 24 hours. The system should display when proof was submitted and flag overdue reviews for staff; it must not imply that approval is guaranteed within 24 hours.
15. A learner may have multiple enrollments, including multiple courses, subject to course availability and business policy.
16. Duplicate or suspicious transaction references should be flagged for manual investigation, not automatically accepted.

## 6. Core user stories

### Visitor
- As a visitor, I want to browse available training programs so that I can compare learning options.
- As a visitor, I want to see whether a course is physical or online and its price before I register.

### Learner
- As a learner, I want to create an account and verify my email so that I can enroll securely.
- As a learner, I want to choose physical or online delivery so that I can select the format that suits me.
- As a learner, I want to see account details and upload my payment statement so that staff can verify my payment.
- As a learner, I want to track whether my payment is pending, approved or rejected.
- As a physical learner, I want class details in my profile and email after approval.
- As an online learner, I want course videos and resources to become available after approval.
- As a learner, I want to resume lessons and track my progress.

### Payment reviewer
- As a reviewer, I want to see pending submissions ordered by age so that I can process them promptly.
- As a reviewer, I want to inspect transaction details and proof before deciding.
- As a reviewer, I want to record a reason and notify the learner when rejecting or requesting more information.

### Course manager
- As a course manager, I want to manage courses and their physical/online offerings.
- As a course manager, I want to add or update physical class start dates, venues and contacts.
- As a course manager, I want to publish modules, lessons and video resources for online learners.

### Administrator
- As an administrator, I want to manage staff permissions, payment instructions and audit history.
- As an administrator, I want visibility into enrollment and review performance.

## 7. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Register, verify email, log in, log out and reset password | Must |
| FR-02 | Learner profile and account dashboard | Must |
| FR-03 | Browse and view published courses | Must |
| FR-04 | Select physical or online offering and confirm price | Must |
| FR-05 | Display configurable payment instructions | Must |
| FR-06 | Upload payment evidence and transaction details | Must |
| FR-07 | Admin payment review queue and decision workflow | Must |
| FR-08 | Email and in-app status notifications | Must |
| FR-09 | Activate enrollment only after approval | Must |
| FR-10 | Physical class logistics in profile and email | Must |
| FR-11 | Protected online modules, lessons, videos and resources | Must |
| FR-12 | Course and offering administration | Must |
| FR-13 | Lesson progress tracking | Should |
| FR-14 | Audit trail and overdue review indicators | Must |
| FR-15 | Search, filters and dashboard reporting | Should |
| FR-16 | Quizzes, certificates and live classes | Later |

## 8. Non-functional requirements

- Security: role-based access, private evidence storage, protected lessons, secure password handling and audit logs.
- Usability: clear instructions, plain language, visible status and low-friction mobile forms.
- Accessibility: keyboard navigation, labels, contrast, focus indicators and captions.
- Responsiveness: public, learner and admin screens usable on mobile, tablet and desktop.
- Reliability: safe retries, backups, error monitoring and no duplicate activation.
- Performance: optimized images, pagination, caching of public catalogue data and CDN delivery for video.
- Maintainability: modular code, documented API, migrations and automated tests.
- Privacy: collect only necessary data and define access/retention rules.

## 9. Key success metrics

- Registration completion rate.
- Course detail to enrollment conversion.
- Percentage of payment submissions containing valid evidence.
- Median and 90th-percentile payment review time.
- Percentage of reviews completed within the 24-hour operational target.
- Email delivery success rate.
- Number of support requests caused by unclear payment instructions.
- Online lesson engagement and course completion.
- Physical learners successfully receiving class logistics before the first session.

## 10. Assumptions and decisions to confirm

The architecture can proceed with the following defaults, but these business decisions must be confirmed before implementation:

- Currency and tax display: assume NPR (Nepalese Rupees).
- Payment methods: bank transfer and/or supported wallet account details, configured by admin.
- Payment approval: manual staff verification only for MVP.
- Review target: within 24 hours, with business-hours/holiday policy to be defined.
- Refund and cancellation rules: must be supplied by Investment Guru.
- Course prices, names, durations, capacity and schedules: must be supplied/managed by staff.
- Video hosting provider and storage budget: select before production.
- Email sender domain and SMTP/transactional provider: configure before launch.
- Whether one course can have multiple batches/cohorts and whether physical seats are limited: confirm with operations.

## 11. Delivery phases

1. **Discovery and design:** confirm business rules, courses, payment accounts, refund policy and UI.
2. **Foundation:** Django project, database, environments, authentication and roles.
3. **Catalogue and enrollment:** courses, offerings, learner dashboard and enrollment records.
4. **Payment workflow:** instructions, uploads, reviewer queue, decisions and audit.
5. **Notifications and physical logistics:** email templates, in-app alerts and class information.
6. **Online learning:** modules, lessons, protected video and progress.
7. **QA and launch:** security, accessibility, responsive tests, training, backups and production rollout.
8. **Enhancements:** quizzes, certificates, gateway automation and reporting.

## 12. Definition of done

The MVP is complete when all Must requirements work end-to-end in staging, staff can operate the payment queue without developer intervention, no pending/rejected learner can access private course benefits, notifications are idempotent, and the business owner has approved the course, payment, privacy and refund content.


## 13. Confirmed deployment and integration decisions

- Keep the existing public website's current design and framework-free implementation. Do not replace or visually redesign the marketing website as part of LMS delivery.
- Deploy the learner/admin application independently to a dedicated LMS subdomain. The working example is `learn.investmentguru.com.np`; the owner must confirm the final domain and DNS access before deployment.
- The public website should link to the LMS for registration, sign-in, enrollment and learner account functions.
- Django REST Framework is the backend API. It owns authoritative course, offering, price, enrollment and payment state.
- Use PostgreSQL for production data and a managed private video service for online lessons. Provider selection remains an implementation decision to finalize before video integration.
- Local development uses Docker Compose; staging and production require separate secrets, databases, storage and email configuration.
