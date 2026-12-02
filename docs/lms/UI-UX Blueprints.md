# UI/UX Blueprints — Investment Guru LMS

## 1. Design principles

The LMS should feel like a natural extension of the current Investment Guru website, not a separate generic school portal.

The existing site uses a dark forest-green/near-black hero treatment, bright green accents, off-white surfaces, DM Sans body text and Manrope headings. Preserve those visual cues and the current logo, spacing language, rounded cards and restrained motion.

### Design tokens (initial)
- Primary green: `#087A46`
- Accent green: `#10A766`
- Dark: `#07120E`
- Main text: `#0C1713`
- Muted text: `#68736E`
- Page background: `#F5F7F3`
- Surface: `#FFFFFF`
- Border: `#DFE5E1`
- Body font: DM Sans
- Heading font: Manrope
- Card radius: 16–24 px, consistent with existing site
- Shadows: subtle; reserve stronger shadows for elevated menus/modals

Use green for primary actions and positive states, amber for pending/review, red for rejected/error, and neutral grey for inactive states. Never rely on color alone; pair every status with text and/or an icon.

## 2. Information architecture

### Public website
- Home
- About
- Services
- Trainings / Course catalogue
- Course detail
- Contact
- Sign in
- Create account

### Learner portal
- Dashboard / Overview
- My Courses
- Enrollment details
- Payment submission and payment history
- Notifications
- Profile and security
- Online classroom (for approved online enrollments)
- Physical class details (for approved physical enrollments)

### Admin portal
- Overview
- Payment review queue
- Payment review detail
- Enrollments
- Learners
- Courses and offerings
- Curriculum / modules / lessons
- Physical batches and class logistics
- Payment instructions
- Notifications / email templates
- Staff and roles
- Audit log
- Settings

## 3. Global navigation

### Public header
Retain the existing logo and responsive header. Add:
- Trainings
- About
- Services
- Contact
- Sign In
- Start Learning / Create Account CTA

On small screens, collapse to a menu with clear focus and expanded-state behavior.

### Learner header/sidebar
Desktop: compact left sidebar with logo, Overview, My Courses, Payments, Notifications and Profile; top bar shows learner name/avatar and account menu.

Mobile: use a compact top bar and bottom navigation or accessible drawer. Keep the most frequent destinations (Home, My Courses, Payments, Profile) reachable without horizontal scrolling.

### Admin navigation
Use a separate admin shell, clearly labelled “Administration”. Desktop sidebar with collapsible groups; mobile drawer. Show reviewer-specific navigation only to authorized roles.

## 4. Screen blueprints

### 4.1 Course catalogue (`trainings.html` evolution)
**Purpose:** help visitors compare offerings and select the right delivery mode.

Layout:
1. Existing dark hero with “Learn the market. Build your edge.”
2. Intro paragraph and search/filter controls.
3. Course cards in responsive grid.
4. Each card: course name, short outcome, level, duration, price range, available modes, next batch/availability and “View course”.
5. Course detail CTA: “Enroll in Physical” and/or “Enroll Online”.

States:
- Loading skeleton.
- No courses available.
- Course full / enrollment closed.
- Course published with one or both modes.
- Error with retry.

### 4.2 Course detail
Sections:
- Course overview and learning outcomes.
- Who should join / prerequisites.
- Syllabus or module outline (public preview only).
- Duration and delivery mode comparison.
- Price, batch information and availability.
- FAQs, cancellation/payment summary and support contact.
- Sticky enrollment CTA on mobile where appropriate.

Do not reveal private video URLs or downloadable premium resources on the public page.

### 4.3 Registration
Single-column card on desktop (or two-column layout with a short benefits panel); full-width on mobile.

Fields:
- Full name
- Email
- Phone
- Password
- Confirm password
- Terms and privacy consent

UX:
- Inline validation and password requirements.
- Clear email-verification next step.
- Preserve non-sensitive entered data after validation errors.
- Do not ask for payment information at registration.

### 4.4 Login and password recovery
- Email and password fields.
- Show/hide password control.
- Forgot password link.
- Clear generic error message that does not reveal whether an email exists.
- Success confirmation for password reset request.
- Redirect to the originally requested protected page after successful login where safe.

### 4.5 Enrollment checkout
Use a guided stepper:
1. Course and mode.
2. Learner details.
3. Review order.
4. Payment instructions.
5. Upload proof.
6. Submission confirmation.

Order summary must display course, selected mode, duration, amount, currency and applicable policy. Show the selected mode prominently and require confirmation before creating the enrollment.

### 4.6 Payment instructions and proof upload
Display a clear payment instruction panel:
- Bank/wallet/provider name.
- Account holder.
- Account number or payment identifier.
- QR code if supplied by the organization.
- Exact amount to pay.
- Reference format/instructions.
- Reminder to use the enrollment/reference identifier when possible.

Upload form:
- Amount paid
- Transaction/reference ID
- Payment date
- Evidence file (JPG, PNG or PDF)
- Optional note

Show accepted formats and file-size limit before upload. Provide upload progress, file preview/removal, validation and a final confirmation step. Never show a fake “payment successful” message; the confirmation must say “Evidence submitted — awaiting manual verification.”

### 4.7 Learner dashboard
Overview cards:
- Active courses
- Pending payment reviews
- Upcoming physical class (when applicable)
- Learning progress (online)
- Recent notifications

Enrollment list:
- Course and mode
- Enrollment/reference number
- Payment status
- Enrollment/access status
- Last update
- “View details”

Dashboard states:
- New learner with no enrollments and a browse-courses CTA.
- Pending review.
- Needs more information.
- Rejected.
- Approved physical.
- Approved online.
- Course completed/archived.

### 4.8 Enrollment detail / payment timeline
A chronological timeline:
- Enrollment created
- Payment instructions viewed (optional event)
- Evidence submitted
- Under review
- Additional information requested / rejected / approved
- Access activated

Show amount, reference, submitted date and reviewer message. Evidence should be visible only to its owner and authorized staff. Allow resubmission only when policy/status permits.

### 4.9 Physical learner view
After approval, show a dedicated “Class information” card:
- Course and batch
- Start date and time
- Venue name and full address
- Map/directions link if supplied
- Contact person, phone/email
- Weekly schedule
- What to bring / preparation
- Important notices

Before approval, show a locked preview explaining that details will appear after payment verification. On logistics updates, show “Updated” timestamp and send an email/in-app notification.

### 4.10 Online classroom
Desktop layout:
- Left course curriculum panel with modules and lessons.
- Main content area with lesson title, video player or content body.
- Previous/next lesson controls.
- Completion toggle and progress indicator.
- Resources and captions/transcript area.

Mobile:
- Video first, curriculum in an expandable drawer/accordion.
- Large touch targets and no forced landscape orientation.
- Remember last lesson and playback position where supported.

Locked state:
- Explain that access is available after payment approval.
- Link to enrollment/payment status, not directly to a public video URL.

### 4.11 Admin dashboard
Summary metrics:
- Pending payment reviews (most prominent)
- Reviews older than target
- Approved enrollments this month
- Active online learners
- Upcoming physical batches

Payment queue table:
- Submission date/time
- Learner
- Course and mode
- Amount
- Transaction reference
- Waiting duration
- Status
- Review action

Filters: status, course, mode, date range, reviewer and overdue. Provide mobile card view rather than a compressed desktop table.

### 4.12 Payment review detail
Two-panel desktop layout:
- Left: learner/enrollment details and transaction metadata.
- Right: evidence preview/download and decision controls.

Actions:
- Approve payment
- Reject payment
- Request more information

Require a confirmation dialog for approval and a reason/message for rejection or request-more-info. Show previous submissions and decisions. After a decision, show the resulting enrollment state and notification status. Do not permit approval if the evidence is missing unless an authorized override policy exists and the override is audited.

### 4.13 Course/content management
Course editor tabs:
- Basics
- Offerings and prices
- Curriculum
- Physical batches
- Publish settings

Lesson editor supports video, text, PDF/resource and external resource types. Show a clear draft/published state and a preview. Confirm before unpublishing content that current learners may be using.

### 4.14 Payment account settings
Restricted admin screen to configure active payment methods and instructions. Mask sensitive account identifiers in list views where practical. Every change should be audited and should not rewrite historic enrollment/payment snapshots.

## 5. Status design system

| Status | Learner-facing label | Meaning |
|---|---|---|
| `DRAFT` | Not submitted | Enrollment not yet submitted |
| `AWAITING_PAYMENT` | Awaiting payment | Instructions available; proof not submitted |
| `PENDING_REVIEW` | Under verification | Evidence received; staff review pending |
| `NEEDS_INFORMATION` | More information required | Learner action required |
| `REJECTED` | Payment not verified | Evidence was not accepted |
| `APPROVED` | Payment verified | Enrollment may be activated |
| `ACTIVE` | Course access active | Learner can access mode-specific benefits |
| `COMPLETED` | Completed | Course participation marked complete |
| `CANCELLED` | Cancelled | Enrollment cancelled under policy |

Payment status and enrollment status are separate concepts. For example, a payment may be approved while the course enrollment is waitlisted or not yet active due to capacity/operational checks.

## 6. Responsive breakpoints

Suggested breakpoints (adjust after testing):
- Small mobile: 360–479 px
- Large mobile: 480–767 px
- Tablet: 768–1023 px
- Desktop: 1024–1439 px
- Wide desktop: 1440 px and above

Use fluid sizing and content-first breakpoints. Avoid fixed-width forms and tables. Test long course names, Nepali phone numbers, large text settings and small screens.

## 7. Accessibility and interaction requirements

- Semantic headings and landmarks.
- Visible keyboard focus and logical tab order.
- Proper labels, descriptions and error associations for every input.
- Sufficient contrast and non-color status indicators.
- Dialog focus management and Escape behavior.
- Captions for videos where available.
- Reduced-motion support; do not require animation to understand state.
- Clear loading, empty, success and failure states.
- Confirm destructive admin actions and prevent accidental double submission.

## 8. Content and microcopy guidance

Use direct, reassuring language:
- “Payment evidence submitted. Our team will review it, usually within 24 hours.”
- “Your payment is being verified. You can check the status here.”
- “Payment verified. Your online course is now available.”
- “Your class details are ready. Review the schedule and venue below.”
- “We couldn't verify this payment. Please review the note and submit updated evidence.”

Avoid phrases that imply a payment gateway has confirmed a bank transfer when staff still need to verify it.

## 9. Key UX acceptance checks

- A visitor can understand the difference between physical and online offerings before checkout.
- A learner can complete enrollment and upload proof on a mobile phone.
- Pending users can see the current status and next action.
- Approved physical users can find all class logistics without contacting support.
- Approved online users can reach lessons in at most a few clear navigation steps.
- Staff can identify the oldest pending payment and complete a review without navigating unrelated screens.
- All critical flows have empty, loading, error and success states.
