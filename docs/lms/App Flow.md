# App Flow — Investment Guru LMS

## 1. End-to-end experience

The application has three connected journeys:
1. Public visitor discovers a course and creates an account.
2. Learner selects a delivery mode, pays externally, uploads evidence and waits for manual review.
3. Staff verifies the payment; the system activates the correct physical or online learning experience.

Payment confirmation is a human decision. Uploading a receipt is not equivalent to payment approval.

## 2. Visitor to learner account

1. Visitor opens Investment Guru website.
2. Visitor selects Trainings.
3. Visitor opens a course detail page.
4. Visitor compares physical and online offerings, price, duration and availability.
5. Visitor clicks the relevant Enroll CTA.
6. If not authenticated, the app asks the visitor to sign in or create an account.
7. Registration collects name, email, phone and password; user accepts Terms and Privacy Policy.
8. System creates an unverified account and sends an email verification link.
9. User verifies email and returns to the intended course.
10. User can now continue enrollment.

**Failure/alternate paths**
- Existing email: direct to login/password reset without exposing unnecessary account information.
- Expired verification link: offer resend.
- Invalid form: preserve safe fields and show inline errors.
- User abandons registration: no enrollment or payment is created until checkout is confirmed.

## 3. Course selection and enrollment

1. Learner selects a course.
2. App displays available offerings: Physical, Online, or both.
3. Learner selects one offering.
4. Backend checks course is published, offering is open and capacity is available.
5. App displays order summary: course, mode, amount, currency, duration and policies.
6. Learner confirms details.
7. Backend creates an enrollment with immutable title/mode/price snapshot and a unique enrollment reference.
8. Enrollment status becomes `AWAITING_PAYMENT`.
9. App displays payment instructions configured by admin.

If the offering is closed/full, do not create a payable enrollment. Show an unavailable state and support contact or waitlist option if the business later enables it.

## 4. External payment and evidence upload

1. Learner reads bank/wallet account details and exact amount.
2. Learner makes payment outside the LMS using the provided method.
3. Learner returns to the enrollment payment page.
4. Learner enters paid amount, transaction/reference ID and payment date.
5. Learner uploads a supported payment statement/screenshot/PDF.
6. Backend validates file type, size, ownership and enrollment state.
7. Backend stores the evidence privately and creates a `PaymentSubmission`.
8. Payment status becomes `PENDING_REVIEW`; enrollment status becomes `PENDING_REVIEW`.
9. App displays confirmation: “Evidence submitted — awaiting manual verification.”
10. System sends a submission receipt email and creates an in-app notification.
11. Admin review queue receives the new item.

**Important:** The learner must not receive course access at this stage.

## 5. Admin manual verification

1. Reviewer signs in to the admin portal.
2. Dashboard highlights pending and overdue reviews.
3. Reviewer opens the oldest/appropriate queue item.
4. Reviewer checks learner, course, amount, transaction reference, payment date and uploaded evidence.
5. Reviewer compares the information with the relevant bank/wallet account records outside the LMS.
6. Reviewer chooses one of three actions:

### A. Approve
- Reviewer confirms payment is received and correct.
- Reviewer confirms the action.
- Backend rechecks permissions and current status inside a database transaction.
- Payment submission becomes `APPROVED`; enrollment becomes `APPROVED` then `ACTIVE` if capacity/operational checks pass.
- Decision and reviewer are written to audit history.
- An idempotent approval event is created.
- System sends payment confirmation and mode-specific onboarding.
- Learner dashboard updates.

### B. Reject
- Reviewer enters a reason and learner-facing explanation.
- Payment submission becomes `REJECTED`.
- Enrollment remains inactive and access remains locked.
- Learner receives an email and in-app notification.
- Learner sees next steps and may contact support or submit a new attempt if policy permits.

### C. Request more information
- Reviewer explains what is missing/unclear.
- Payment submission becomes `NEEDS_INFORMATION`.
- Enrollment stays inactive.
- Learner receives notification and can upload corrected evidence.
- A new submission is linked to the same enrollment; prior evidence and decisions remain in history.

The review target is within 24 hours. The admin dashboard should show elapsed time and flag reviews approaching or exceeding the target. Do not auto-approve after 24 hours.

## 6. Physical course activation flow

1. Payment is approved.
2. Backend confirms the enrollment mode is `PHYSICAL`.
3. Backend checks the physical session has the necessary details or clearly marks fields as pending setup.
4. Learner receives a payment-approved email.
5. Learner receives a physical course onboarding email when class logistics are ready.
6. Learner signs in and opens My Courses → course → Class Information.
7. Learner sees:
   - Class start date/time
   - Venue and full address
   - Schedule
   - Contact person and contact details
   - Preparation notes and instructions
   - Last updated timestamp
8. If staff changes material class details, the learner receives an update email/in-app alert.

If the payment is approved before the physical batch has been scheduled, show “Payment verified — class details will be published soon” and notify the learner when the details are added. Never invent or display incomplete logistics as confirmed facts.

## 7. Online course activation flow

1. Payment is approved.
2. Backend confirms the enrollment mode is `ONLINE`.
3. Enrollment becomes active.
4. Backend creates an idempotent access-granted event.
5. Learner receives a payment-approved/course-access email.
6. Learner signs in and opens My Courses.
7. Learner opens the online classroom.
8. Backend checks active approved enrollment for the matching course.
9. Learner sees published modules and lessons.
10. When learner opens a video lesson, backend authorizes playback and requests a short-lived signed playback token/URL from the video provider.
11. Learner watches video, views transcript/resources and marks lesson complete.
12. Progress is saved and dashboard completion indicators update.

If payment is pending, rejected, cancelled or enrollment inactive, protected lessons and video playback remain inaccessible.

## 8. Learner dashboard flow

Dashboard load:
1. Authenticate learner.
2. Fetch own profile, enrollments, payment statuses, notifications and progress.
3. Render cards based on each enrollment state.

State-specific actions:
- No enrollment: Browse courses.
- Awaiting payment: View payment instructions / submit proof.
- Pending review: View submission and timeline.
- Needs information: Read reviewer note and upload updated evidence.
- Rejected: Read reason and follow resubmission/support policy.
- Approved physical: View class information.
- Approved online: Continue learning.
- Completed: View course history and future certificate options if implemented.

The backend must scope every dashboard query to the authenticated learner.

## 9. Admin operating flows

### Payment queue
1. Reviewer opens queue.
2. Filters pending items by age, course or status.
3. Opens a submission and previews evidence.
4. Checks payment against external account records.
5. Approves, rejects or requests information.
6. Sees updated queue and audit event.

### Course publishing
1. Course manager creates draft course.
2. Adds course description, outcomes, duration and cover image.
3. Creates one or more physical/online offerings with prices and capacity.
4. For physical offerings, configures batch/session logistics.
5. For online offerings, creates modules and lessons and attaches video assets/resources.
6. Previews learner view.
7. Publishes course and offerings.
8. Monitors enrollments and updates content/logistics.

### Payment instruction management
1. Administrator opens payment settings.
2. Adds or edits provider/account instructions and QR code.
3. Activates the correct instruction version.
4. System audits the change.
5. New enrollments use current instructions; historic payment records retain their snapshot.

## 10. State and permission matrix

| User state | Payment evidence | Physical details | Online lessons |
|---|---:|---:|---:|
| Visitor | No | No | Public previews only |
| Registered, unverified | No | No | No |
| Verified, no enrollment | No | No | No |
| Awaiting payment | Yes | No | No |
| Pending review | View own submission | No | No |
| Needs information | Resubmit evidence | No | No |
| Rejected | View own history; resubmit if allowed | No | No |
| Approved/active physical | View own history | Yes | No |
| Approved/active online | View own history | No | Yes |
| Staff reviewer | Authorized review only | Only if separately permitted | No automatic learner access |
| Course manager | No payment approval unless separately granted | Manage assigned sessions | Manage course content |

## 11. Email and in-app notification events

| Event | Recipient | Content |
|---|---|---|
| Account created | Learner | Verify email |
| Email verified | Learner | Account ready |
| Payment evidence submitted | Learner + reviewer queue | Submission reference and pending status |
| Payment approved | Learner | Payment verified and enrollment activated |
| Payment rejected | Learner | Reason and next steps |
| More information requested | Learner | Missing information and resubmission link |
| Physical details published | Physical learner | Start date, location, schedule and contact |
| Physical details updated | Physical learner | Summary of changed details |
| Online access granted | Online learner | Course access link and getting-started steps |
| New lesson/module published (optional) | Online learner | Course update |
| Password reset requested | Learner | Secure reset link |

Email jobs must be idempotent and retry transient failures. Do not put private lesson URLs or payment evidence attachments in notification emails.

## 12. Navigation map

```text
PUBLIC
Home -> Trainings -> Course Detail -> Select Mode -> Sign in/Register
                                                  |
                                                  v
LEARNER                                      Enrollment Checkout
                                                  |
                                           Payment Instructions
                                                  |
                                            Upload Evidence
                                                  |
                                             Pending Review
                                                  |
                                      +-----------+-----------+
                                      |                       |
                                   Rejected                Approved
                                      |                       |
                                 Resubmit/support       +-----+------+
                                                        |            |
                                                     Physical      Online
                                                        |            |
                                                  Class Details   My Learning
                                                                     |
                                                               Modules/Lessons
                                                                     |
                                                               Video/Resources

ADMIN
Login -> Dashboard -> Payment Queue -> Review Detail -> Decision
  |                                                |       |
  +-> Courses/Offerings -> Curriculum              |       +-> Notify learner
  +-> Physical Sessions                            |
  +-> Payment Instructions                         +-> Audit history
  +-> Learners/Enrollments
  +-> Staff/Roles/Settings
```

## 13. Critical edge cases

- Learner uploads the same evidence twice: detect likely duplicate reference/file and warn; preserve audit history.
- Two reviewers act at the same time: lock/recheck status so only one valid transition succeeds.
- Reviewer approves while email service is down: commit the decision and queue/retry email; do not roll back the verified payment.
- Learner pays the wrong amount: request information or reject according to configured policy; never silently alter the order amount.
- Payment arrives after enrollment closes: route to staff exception handling; do not auto-activate.
- Physical class details are not ready at approval: show pending logistics and notify later.
- Course is unpublished after enrollment: existing approved learners retain access according to policy; new enrollments stop.
- Video provider is unavailable: show a recoverable playback error; do not expose a public fallback URL.
- User changes email: require verification of the new address and preserve account ownership.
- Account is disabled: revoke sessions and deny protected content.

## 14. Operational checklist for launch

- Confirm course catalogue, modes, fees, capacity and schedules.
- Confirm official payment account details and reference instructions.
- Approve Terms, Privacy Policy and refund/cancellation policy.
- Configure staff reviewers and role permissions.
- Configure email sender, SPF/DKIM/DMARC and templates.
- Configure private storage and video hosting.
- Test approval, rejection and request-information paths.
- Test physical logistics and online video access with separate test accounts.
- Verify no private files/lessons are reachable when logged out or using another learner's URL.
- Train staff on payment review and the 24-hour target.
- Establish support contact, backups, monitoring and incident process.
