# Frontend integration

These are integration examples, not a complete LMS UI.

1. Load Supabase JS v2 before importing `supabase-client.js`.
2. Replace the project URL and publishable/anon key placeholders.
3. Set the deployed Worker URL in `protected-video.js`.
4. Use Supabase Auth for signup, login, logout and password recovery.
5. Query courses and lessons using the authenticated Supabase client; RLS filters rows.
6. Call `playProtectedLesson(videoElement, lessonId)` after the user selects an authorised lesson.

## Native video playback

Native `<video>` cannot attach an Authorization header to each Range request. The Worker therefore exposes a session endpoint: the frontend sends the Supabase bearer token to `POST /api/lessons/{id}/session`; the Worker validates it with Supabase Auth, performs an RLS-filtered lesson lookup, and sets a five-minute, HttpOnly, Secure, SameSite=Strict cookie scoped to that lesson's stream path. The browser then requests the stream URL and includes the cookie automatically. The Worker streams from the private R2 binding and supports seeking.

Map the Worker to a same-site custom subdomain (for example, `media.example.com`) and set the exact LMS origin in `ALLOWED_ORIGIN`. Browser third-party-cookie restrictions can block cookies when the Worker remains on an unrelated `workers.dev` domain.

The session cookie is a short-lived playback capability, not DRM. It can be used during its expiry window and an authorised viewer can still record the screen. Add rate limiting and consider user-specific watermarking for deterrence.

Load Supabase JS v2 using the official documentation: https://supabase.com/docs/reference/javascript/installing
