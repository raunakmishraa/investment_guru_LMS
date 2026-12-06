# Investment Guru LMS

Investment Guru LMS is a responsive learning platform built with a free-first, Docker-free development architecture.

## Stack

- **Frontend:** Vite + JavaScript + Supabase JS. Responsive public course catalogue, authentication, student dashboard, course curriculum, payment proof submission and admin management.
- **Backend:** Supabase Auth + PostgreSQL + Row Level Security + Edge Functions.
- **Payments:** manual bank-transfer receipt workflow with administrator review.
- **Video:** private Cloudflare R2 bucket + Cloudflare Worker with short-lived HttpOnly playback cookies and HTTP byte-range streaming.

The existing marketing website remains in [investment_guru_2.O](https://github.com/raunakmishraa/investment_guru_2.O); the LMS app lives in this repository under `frontend/`.

## Run locally without Docker

Use a hosted Supabase development project. The Supabase CLI is for migrations and deployment; **do not run `supabase start`**, because it requires Docker/Podman.

1. Create a Supabase project at https://supabase.com/dashboard.
2. Apply SQL migrations in `supabase/migrations/` in timestamp order.
3. Create a private Supabase Storage bucket named `payment-proofs`.
4. Configure `frontend/.env` from `frontend/.env.example`.
5. Run frontend: `cd frontend; npm install; npm run dev`.
6. Configure `cloudflare/video-worker/.dev.vars` and run Worker: `cd cloudflare/video-worker; npm install; npm run dev`.
7. Open http://localhost:5173.

Detailed setup and testing instructions: [Docker-free local setup](docs/lms/DOCKER-FREE-LOCAL-SETUP.md).

## Deploy

- Link the Supabase project and push migrations with the Supabase CLI; deploy Edge Functions separately.
- Create a private R2 bucket named `investment-guru-private-videos`.
- Configure Worker secrets and R2 binding, then deploy with Wrangler.
- Set the frontend environment variables and deploy the Vite `dist/` directory to a static host.
- Map the Worker to a same-site HTTPS subdomain for native video playback cookies.

## Admin setup

Create an account through the app, then promote the first administrator from the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
```

Never expose service-role or R2 secret keys in frontend environment variables.

## Scope and limitations

This is an initial working LMS frontend integrated with the existing Supabase schema. Manual payment verification is implemented; no online payment gateway is configured. R2 stores MP4 objects and the Worker streams them; R2 does not transcode video to HLS/DASH. The video playback token is short-lived access control, not DRM. Configure real Supabase/Cloudflare accounts, secrets, email settings, domains, and storage before production launch.
