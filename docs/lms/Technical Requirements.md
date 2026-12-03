# Technical Requirements — Supabase and Cloudflare

## Technology decisions

| Layer | Selected technology | Purpose |
|---|---|---|
| Frontend | Existing static HTML/CSS/JS site, integrated as LMS screens | Responsive student/admin experience |
| Identity | Supabase Auth | Signup, login, email verification, recovery, JWT |
| Database | Supabase PostgreSQL | LMS relational data |
| Authorisation | PostgreSQL RLS | Enforce student/admin/course permissions |
| Server-side operations | Supabase Edge Functions | Privileged actions; never expose service-role key |
| Video object storage | Cloudflare R2 private bucket | Store source/encoded MP4 objects |
| Video gateway | Cloudflare Workers | Validate sessions, issue scoped playback cookies, stream R2 bytes |
| Browser video | Native HTML5 video | Playback and seeking using byte ranges |

Django, Django REST Framework, Docker and the Django hosting workflow are no longer part of the selected architecture.

## Supabase setup

1. Create a Supabase project.
2. Configure Auth site URL and exact production/local redirect URLs.
3. Enable email confirmation and password recovery.
4. Apply migrations with `supabase db push`.
5. Keep RLS enabled on every exposed table.
6. Create the first administrator by securely updating that user's `profiles.role` to `admin` from the Supabase SQL editor/dashboard. The database trigger prevents a browser user from changing their own role.
7. Deploy Edge Functions and set their secrets in Supabase; service-role credentials must remain server-side.

The migration creates profiles, courses, modules, lessons, enrollments, subscriptions and lesson progress. Free courses, previews, active enrollments and active subscriptions are checked by RLS.

## Cloudflare R2 and Worker setup

1. Create an R2 bucket named `investment-guru-private-videos` (or update Wrangler configuration).
2. Keep public bucket access disabled. Do not enable an R2.dev public URL.
3. Upload videos with object keys stored in `lessons.video_object_key`, for example `courses/technical-analysis/lesson-01.mp4`.
4. Bind the bucket to the Worker as `VIDEOS`.
5. Set Worker secrets from `cloudflare/video-worker`:
   - `npx wrangler secret put SUPABASE_URL`
   - `npx wrangler secret put SUPABASE_ANON_KEY`
   - `npx wrangler secret put PLAYBACK_TOKEN_SECRET` (generate locally with `python -c "import secrets; print(secrets.token_urlsafe(48))"`)
6. Set `ALLOWED_ORIGIN` to the exact LMS origin in `wrangler.toml`.
7. Map the Worker to a same-site custom domain such as `media.example.com`. Avoid using an unrelated `workers.dev` host for production playback because browser third-party-cookie restrictions can block the session cookie.
8. Deploy with `npx wrangler deploy`.

### Playback security flow

1. Frontend sends `POST /api/lessons/{lessonId}/session` with the Supabase access token.
2. Worker validates the token against Supabase Auth `/auth/v1/user`.
3. Worker queries the lesson through PostgREST while forwarding the same user's JWT. PostgreSQL RLS decides whether that user can read the lesson.
4. If authorised, Worker creates a five-minute HMAC-signed playback token containing the lesson ID, user ID and private R2 object key. It returns it only as a Secure, HttpOnly, SameSite=Strict cookie scoped to that lesson's stream path.
5. Native video requests `GET /api/lessons/{lessonId}/stream`; browser sends the cookie automatically. Worker verifies the signature and expiry, then streams from its private R2 binding.
6. The Worker supports HTTP byte ranges for seeking and does not return an R2 origin URL.

The cookie is a short-lived playback capability. It is not DRM; a viewer can still capture media during its validity window. Configure rate limiting and monitor Worker/R2 usage.

## Video delivery caveats

- R2 is object storage, not a transcoding or DRM product.
- This implementation streams MP4 objects. Prepare web-optimised MP4s (H.264 video + AAC audio, fast-start metadata) before upload.
- For adaptive HLS/DASH, add an encoding pipeline and protect every segment/manifest request with a scoped playback session.
- Native `<video>` cannot set custom Authorization headers, which is why the Worker uses a cookie exchange. Set `crossOrigin="use-credentials"` before assigning the stream URL.
- Users can still screen-record or capture delivered media. Authentication protects access and link sharing, not the content after it reaches an authorised device.
- Rate-limit the Worker, monitor R2 operations, and consider per-user visible watermarking.

## Environment variables and secrets

Browser:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (or publishable key)
- `VIDEO_WORKER_URL`

Supabase Edge Function:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `ALLOWED_ORIGIN`

Cloudflare Worker:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `PLAYBACK_TOKEN_SECRET` (server-side secret)
- `ALLOWED_ORIGIN` (non-secret Worker variable)
- R2 binding `VIDEOS`

Never commit real secrets, service-role keys, R2 access keys, or production .env files. Use Cloudflare/Supabase secret stores.

## Free-tier and cost notes

Supabase and Cloudflare have free allowances and usage limits that can change. R2's published free tier has included 10 GB-month storage, 1 million Class A operations and 10 million Class B operations; check current pricing before launch. Egress is free for R2, but storage and operations beyond included allowances are billable. Encoding, email delivery, domains, payment gateway fees and higher usage may also cost money.

## Deployment checklist

- [ ] Supabase project created; migrations applied.
- [ ] Auth redirect URLs and email templates configured.
- [ ] RLS reviewed and tested as anon, student, enrolled student, subscriber and admin.
- [ ] First admin role assigned through trusted operator access.
- [ ] R2 bucket private; no public bucket URL enabled.
- [ ] Worker secrets and allowed origin configured.
- [ ] Worker mapped to same-site custom domain for playback cookies.
- [ ] Video object keys populated for lessons.
- [ ] Worker tests cover 401, inaccessible lesson, 404, full response, HEAD and Range/206.
- [ ] Frontend playback tested in supported browsers with cookie credentials enabled.
- [ ] Production monitoring, backups, rate limits and payment webhook verification configured.
