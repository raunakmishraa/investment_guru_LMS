# Application Flow — Supabase LMS

## Authentication

1. Visitor signs up through Supabase Auth.
2. Supabase verifies email according to project settings.
3. A database trigger creates a `profiles` row with the default `student` role.
4. Login returns a short-lived access token and refresh token managed by Supabase JS.
5. Password recovery and email confirmation use configured redirect URLs.

## Course discovery and enrolment

1. Browser requests published courses from Supabase.
2. RLS returns public/free courses to visitors and only entitled course data to authenticated users.
3. A student opens a course and sees its published modules and lessons according to RLS.
4. Free course enrolment may be granted by an admin or by a dedicated trusted free-enrolment function.
5. Paid enrolment is granted only after a verified payment webhook or trusted admin action updates the enrollment/subscription records.

## Protected video playback

1. Signed-in student selects a lesson.
2. Frontend requests `GET /api/lessons/{lessonId}/stream` from the Cloudflare Worker with `Authorization: Bearer <Supabase access token>`.
3. Worker validates the token with Supabase Auth `/auth/v1/user`.
4. Worker queries the lesson row through Supabase PostgREST, forwarding the student's JWT.
5. PostgreSQL RLS verifies publication and entitlement. Inaccessible lessons return no row.
6. Worker reads the matching key from its private R2 bucket binding and streams MP4 bytes, supporting Range requests.
7. No public R2 URL or permanent unauthenticated video URL is issued.

## Progress tracking

1. Player emits progress updates at a sensible interval and on pause/end.
2. Frontend upserts the user's `lesson_progress` row.
3. RLS enforces that the row belongs to the current user and the lesson is accessible.

## Admin actions

1. Admin signs in with Supabase Auth.
2. Admin dashboard requests data through RLS.
3. Privileged operations (such as manual enrolment) call an Edge Function.
4. The function validates the JWT, checks the trusted profile role, and only then uses server-side service credentials.

## Security boundary

Hiding a lesson URL in the UI is not security. Database RLS and Worker authentication are the enforcement points. A determined authorised viewer can still screen-record content.
