# Backend Schema — Supabase PostgreSQL

The LMS backend is Supabase PostgreSQL. All student-facing tables have Row Level Security (RLS) enabled. Auth identity is stored in `auth.users`; public profile details live in `public.profiles`.

## Tables

- **profiles** — Auth user ID, name, avatar and trusted role (`student` or `admin`). A database trigger creates a student profile at signup.
- **courses** — Course metadata, slug, price, free flag and publication status.
- **course_modules** — Ordered groups of lessons within a course.
- **lessons** — Lesson metadata, module/course IDs, preview/publication flags, duration and private R2 object key.
- **enrollments** — User-to-course access grants with status and optional expiry.
- **subscriptions** — Subscription status and billing-provider references. A trusted webhook/Edge Function must update this table; clients cannot grant themselves subscriptions.
- **lesson_progress** — Per-user watched seconds, completion and last-watched timestamp.

## Relationships

```
auth.users 1---1 profiles
profiles 1---N enrollments N---1 courses
profiles 1---N subscriptions
courses 1---N course_modules
courses 1---N lessons
course_modules 1---N lessons
profiles 1---N lesson_progress N---1 lessons
```

## Access model

- Anonymous users can read published free courses and published preview lessons.
- Authenticated students can read published courses/lessons only when free, preview-enabled, enrolled, or covered by an active subscription.
- Users can read/update only their own basic profile and progress.
- Users can read their own enrollments/subscriptions but cannot create or modify access grants.
- Admins can manage course content and enrolments. Admin role assignment is a trusted operator action, never a signup field.
- The helper `has_course_access(uuid)` is used by RLS and the video gateway's lesson lookup.

## Video object metadata and playback

`lessons.video_object_key` stores a private R2 key, not a public URL. Example:

`courses/technical-analysis/module-01/lesson-01.mp4`

The browser first calls the Worker session endpoint with its Supabase access token. The Worker validates the token with Supabase Auth and queries the lesson row while forwarding the user's JWT. PostgreSQL RLS filters inaccessible lessons. On success, the Worker issues a five-minute HMAC-signed, HttpOnly cookie scoped to that lesson's stream path. The signed cookie carries the private object key; the stream endpoint verifies its signature and expiry before reading the object from the private R2 bucket. The R2 bucket itself remains private and its origin URL is never sent to the browser.

## Important operational notes

- Subscription rows must be written only by trusted payment webhooks/Edge Functions after payment-provider verification. A client-side success redirect is not proof of payment.
- The example schema treats an active subscription as access to all courses; replace this with plan-to-course entitlements if plans differ.
- Review and test all policies in a non-production project before launch.
- Admin access is controlled by `profiles.role`; protect SQL editor and service-role credentials.
- The playback cookie is a short-lived access capability, not DRM; it does not prevent screen recording.
