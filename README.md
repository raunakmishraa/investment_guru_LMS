# Investment Guru LMS

A free-first learning management system foundation using **Supabase + Cloudflare R2 + Cloudflare Workers**. The separate public marketing website remains in [investment_guru_2.O](https://github.com/raunakmishraa/investment_guru_2.O).

## Architecture

- **Supabase Auth** — signup, login, email verification, password reset and JWTs.
- **Supabase PostgreSQL** — profiles, courses, lessons, enrollments, subscriptions and progress.
- **Postgres Row Level Security (RLS)** — enforces course and lesson access at the data layer.
- **Supabase Edge Functions** — privileged server-side operations (example: admin enrollment).
- **Cloudflare R2** — private video object storage; the bucket is not public.
- **Cloudflare Worker** — validates the Supabase user at playback-session creation, checks lesson visibility through RLS, and streams private R2 objects using a short-lived, HttpOnly playback cookie.
- **Static frontend integration** — browser client examples for Supabase Auth and protected native video playback.

Django and its deployment scaffold have been removed. No credentials or production secrets are included.

## Repository layout

- `supabase/migrations/` — database schema, helper functions, triggers and RLS policies.
- `supabase/functions/admin-enroll-user/` — example admin-only Edge Function.
- `cloudflare/video-worker/` — authenticated R2 video streaming Worker.
- `frontend-integration/` — browser-side Supabase and video-player examples.
- `docs/lms/` — product, flow, schema, technical and UI/UX documentation.

## Quick start

1. Create a Supabase project and install the Supabase CLI.
2. Copy `.env.example` to your local environment file and fill in your project URL and publishable/anon key.
3. Run `supabase link --project-ref YOUR_PROJECT_REF`, then `supabase db push`.
4. Deploy the Edge Function with `supabase functions deploy admin-enroll-user`; set its service-role key and allowed origin as function secrets.
5. Create a **private** R2 bucket named `investment-guru-private-videos`.
6. From `cloudflare/video-worker`, run `npm install`; set Worker secrets `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `PLAYBACK_TOKEN_SECRET` using Wrangler.
7. Set `ALLOWED_ORIGIN` to the exact LMS origin in `wrangler.toml`, and bind the private bucket as `VIDEOS`.
8. Map the Worker to a same-site custom domain (for example, `media.example.com`) so browsers accept its HttpOnly playback cookie.
9. Deploy with `npx wrangler deploy`; configure the frontend with the Supabase URL, publishable/anon key and Worker URL.
10. Upload optimised MP4 files to R2 and save each private object key in its `lessons.video_object_key` row.

Never put a service-role key or R2 credentials in browser code. See [Technical Requirements](docs/lms/Technical%20Requirements.md) for full configuration.

## Local checks

- Review and apply SQL migration to a non-production Supabase project first.
- Worker: `cd cloudflare/video-worker && npm install && npm run typecheck`.
- Frontend: serve over HTTP(S); ES modules do not work reliably from `file://`.

## Important limitations

This is an implementation foundation, not a deployed production service. You must create/configure your own Supabase and Cloudflare accounts, set secrets, upload videos, configure origins and connect the existing LMS screens. R2 is object storage, not a transcoding service: the Worker streams MP4 files with byte-range support. The Worker exchanges a Supabase-authenticated request for a five-minute, lesson-scoped HttpOnly cookie; map it to a same-site domain for native video playback. Screen recording cannot be fully prevented. Add rate limiting and production monitoring before launch.
