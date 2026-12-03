# Investment Guru LMS

A free-first learning management system foundation using **Supabase + Cloudflare R2 + Cloudflare Workers**. The separate public marketing website remains in [investment_guru_2.O](https://github.com/raunakmishraa/investment_guru_2.O).

## Architecture

- **Supabase Auth** — signup, login, email verification, password reset and JWTs.
- **Supabase PostgreSQL** — profiles, courses, lessons, enrollments, subscriptions and progress.
- **Postgres Row Level Security (RLS)** — enforces course and lesson access at the data layer.
- **Supabase Edge Functions** — privileged server-side operations (example: admin enrollment).
- **Cloudflare R2** — private video object storage; the bucket is not public.
- **Cloudflare Worker** — authenticates the Supabase user, checks lesson visibility through RLS, and streams private R2 objects including HTTP Range requests.
- **Static frontend integration** — browser client examples for Supabase Auth and protected video playback.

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
4. Deploy the Edge Function with `supabase functions deploy admin-enroll-user`.
5. Create a **private** R2 bucket, install Wrangler, and configure `cloudflare/video-worker/wrangler.toml`.
6. Set Worker secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`; bind the private bucket as `VIDEOS`.
7. Deploy the Worker from `cloudflare/video-worker` with `npx wrangler deploy`.
8. Configure the frontend with the Supabase project URL, publishable/anon key, and Worker URL. Never put a service-role key or R2 credentials in browser code.

Detailed steps and security notes: [Technical Requirements](docs/lms/Technical%20Requirements.md).

## Local checks

- SQL migration: review and apply to a non-production Supabase project first.
- Worker: `cd cloudflare/video-worker && npm install && npx tsc --noEmit` (requires the Wrangler/Workers types listed in package.json).
- Frontend integration: serve the repository over HTTP(S); ES modules do not work reliably from `file://`.

## Important limitations

This is an implementation foundation, not a deployed production service. You must create/configure your own Supabase and Cloudflare accounts, set secrets, upload videos, configure allowed frontend origins, and connect the existing LMS screens. R2 is object storage, not a transcoding service: the initial Worker streams MP4 files with byte-range support. For adaptive HLS/DASH and DRM, add a dedicated encoding/streaming provider later. Screen recording cannot be fully prevented.
