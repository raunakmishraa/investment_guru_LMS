# Frontend integration

These are integration examples, not a complete LMS UI.

1. Load Supabase JS v2 before importing `supabase-client.js`.
2. Replace the project URL and publishable/anon key placeholders.
3. Set the deployed Worker URL in `protected-video.js`.
4. Use Supabase Auth methods for signup, login, logout and password reset.
5. Query courses/lessons using the authenticated Supabase client; RLS filters rows.
6. Use the protected video Worker only after a signed-in user requests a lesson.

**Video playback note:** Native `<video src>` cannot attach an Authorization header. The sample fetches an MP4 into a Blob URL and is suitable only for small demos. For large lessons, implement a player that can attach auth headers to every byte-range request, or exchange the Supabase session for a short-lived, HttpOnly playback cookie at a same-site Worker endpoint. Never make the R2 bucket public or put an R2 access key in the browser.

Load the SDK (for example) from the official Supabase JS v2 CDN documentation: https://supabase.com/docs/reference/javascript/installing
