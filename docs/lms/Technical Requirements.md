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
| Video gateway | Cloudflare Workers | Validate Supabase session, query lesson under RLS, stream R2 bytes |
| Browser video | HTML5 video / future HLS-capable player | Playback UI |

Django, Django REST Framework, Docker and the Django hosting workflow are no longer part of the selected architecture.

## Supabase setup

1. Create a Supabase project.
2. Configure Auth site URL and exact production/local redirect URLs.
3. Enable email confirmation and password recovery.
4. Apply migrations with `supabase db push`.
5. Keep RLS enabled on every exposed table.
6. Create the first administrator by securely updating that user's `profiles.role` to `admin` from the Supabase SQL editor/dashboard. Do not allow users to set their own role or accept role from signup metadata.
7. Deploy Edge Functions and set their secrets in Supabase; service-role credentials must remain server-side.

The migration creates profiles, courses, modules, lessons, enrollments, subscriptions and lesson progress. Free courses, previews, active enrollments and active subscriptions are checked by RLS.

## Cloudflare R2 setup

1. Create an R2 bucket named `investment-guru-private-videos` (or update Wrangler configuration).
2. Keep public bucket access disabled. Do not enable an R2.dev public URL.
3. Upload videos with object keys stored in `lessons.video_object_key`, for example `courses/technical-analysis/lesson-01.mp4`.
4. Bind the bucket to the Worker as `VIDEOS`.
5. Set Worker secrets:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
6. Set `ALLOWED_ORIGIN` to the exact LMS origin in `wrangler.toml`.
7. Deploy with `npx wrangler deploy`.

The Worker calls Supabase Auth `/auth/v1/user` to validate the bearer token, then queries the lesson through PostgREST using the same user's JWT. RLS therefore decides whether the user can see the lesson. The Worker retrieves the private R2 object only after the query returns an authorised row. It supports HTTP byte ranges for seeking and does not return the R2 origin URL.

## Video delivery caveats

- R2 is object storage, not a transcoding or DRM product.
- This implementation streams MP4 objects. Prepare web-optimised MP4s (H.264 video + AAC audio, fast-start metadata) before upload.
- For larger libraries, add an HLS encoding pipeline and a player that can attach an access token to every segment request, or issue short-lived, scoped playback cookies from a same-site Worker.
- A browser's native `<video>` element cannot attach an Authorization header. The included Blob playback example is only for small demo files; it downloads the full file before playback and is not suitable for large lessons.
- Users can still screen-record or capture delivered media. Authentication protects access and link sharing, not the content after it reaches an authorised device.
- Rate-limit the Worker, monitor R2 operations, and consider per-user visible watermarking.

## Environment variables and secrets

Browser:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY` (or publishable key)
- `VIDEO_WORKER_URL`

Server-side only:
- Supabase Edge Function `SUPABASE_SERVICE_ROLE_KEY`
- Worker `SUPABASE_URL` and `SUPABASE_ANON_KEY`
- Cloudflare R2 credentials only for trusted upload/admin tooling

Never commit real secrets, service-role keys, R2 access keys, or production .env files. Use Cloudflare/Supabase secret stores.

## Free-tier and cost notes

Supabase and Cloudflare have free allowances and usage limits that can change. R2's published free tier has included 10 GB-month storage, 1 million Class A operations and 10 million Class B operations; check current pricing before launch. Egress is free for R2, but storage and operations beyond included allowances are billable. Encoding, email delivery, domains, payment gateway fees and higher usage may also cost money.

## Deployment checklist

- [ ] Supabase project created; migrations applied.
- [ ] Auth redirect URLs and email templates configured.
- [ ] RLS reviewed and tested as anon, student, enrolled student, subscriber and admin.
- [ ] First admin role assigned through trusted admin tooling.
- [ ] R2 bucket private; no public bucket URL enabled.
- [ ] Worker secrets and allowed origin configured.
- [ ] Video object keys populated for lessons.
- [ ] Worker tests cover 401, inaccessible lesson, 404, full response, HEAD and Range/206.
- [ ] Frontend playback uses an auth-capable streaming strategy for large files.
- [ ] Production monitoring, backups, rate limits and payment webhook verification configured.
