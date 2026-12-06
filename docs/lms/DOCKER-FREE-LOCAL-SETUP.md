# Docker-free development and testing

This repository runs its browser frontend and Cloudflare Worker locally while using a **hosted Supabase project**. Do not run `supabase start`: that command starts local containers and requires Docker/Podman. The Supabase CLI is still useful for linking, migrations and deploying Edge Functions.

## 1. Install prerequisites

- Node.js 20 LTS or newer
- Git
- Supabase CLI (use `npx supabase`; no global install required)
- Wrangler is installed by the Worker package

No Docker, PostgreSQL installation or local Supabase stack is required.

Check:

```powershell
node --version
npm --version
git --version
```

## 2. Create a hosted Supabase development project

1. Create a project at https://supabase.com/dashboard.
2. In Project Settings -> API, copy the Project URL and publishable key (or legacy anon key).
3. In SQL Editor, run the migration files in timestamp order:
   - `supabase/migrations/202612030001_initial_lms_schema.sql`
   - `supabase/migrations/202612060001_payment_submissions.sql`
4. In Storage, create a bucket named `payment-proofs` and keep it **private**.
5. In Authentication -> URL Configuration, add your local frontend URL `http://localhost:5173` to Site URL / Redirect URLs as appropriate.
6. For a first admin, sign up using the app, then promote that profile from the SQL Editor as the project owner:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'YOUR_ADMIN_EMAIL');
```

Never expose the Supabase service-role key in frontend code or a VITE_ variable.

## 3. Configure and run the frontend

From the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
```

Edit `frontend/.env` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_VIDEO_WORKER_URL=http://localhost:8787`
- public bank display details (optional)

Then:

```powershell
npm install
npm run dev
```

Open http://localhost:5173.

The frontend includes public course browsing, signup/login/password reset, student dashboard, course curriculum, payment receipt submission, admin course/module/lesson management, payment verification and protected video playback.

## 4. Configure the Cloudflare Worker for local playback

In a second PowerShell window:

```powershell
cd cloudflare/video-worker
npm install
```

Create `.dev.vars` in this directory (this file is gitignored):

```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_LEGACY_ANON_KEY
PLAYBACK_TOKEN_SECRET=PASTE_A_RANDOM_SECRET
ALLOWED_ORIGIN=http://localhost:5173
```

Generate a strong local signing secret in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Put the generated value in `PLAYBACK_TOKEN_SECRET`. Set the R2 binding in `wrangler.toml` to your bucket name. For local-only testing Wrangler simulates R2 locally. Start the Worker:

```powershell
npm run dev
```

Worker should be available at http://localhost:8787.

### Local R2 versus real R2

By default, Wrangler uses local R2 emulation. This lets you test the Worker without Cloudflare credentials, but the uploaded sample video exists only in the local emulator. To test real Cloudflare R2, create the private bucket in your Cloudflare account, authenticate with `npx wrangler login`, and use Wrangler's remote R2 mode / remote binding supported by your installed Wrangler version. Do not make the bucket public.

Upload a local sample video to the local R2 emulator (bucket name must match `wrangler.toml`):

```powershell
npx wrangler r2 object put investment-guru-private-videos/courses/demo/lesson-01.mp4 --file="C:\\Videos\\lesson-01.mp4" --local
```

Create a course, module and lesson in the Admin screen. Set the lesson's R2 object key to `courses/demo/lesson-01.mp4`. Ensure the course and lesson are published and the student has an active enrollment before testing playback.

## 5. Deploy the Supabase Edge Function (optional for local testing)

The included frontend's admin page performs enrollment activation under the admin RLS policies. The Edge Function remains available for server-side/admin integrations. Link the project and deploy:

```powershell
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy admin-enroll-user
npx supabase secrets set ALLOWED_ORIGIN=http://localhost:5173
```

Set the required Supabase URL, anon key and service-role key as function secrets using the Supabase dashboard or CLI. The service-role key must stay server-side.

## 6. Test the complete flow

1. Sign up as a student; verify email if confirmation is enabled.
2. Sign up a separate admin account and promote its profile with the SQL statement above.
3. Sign in as admin, create a course, add a module and lesson, then publish the course.
4. Sign in as a student, open a paid course, submit the payment reference and receipt.
5. Sign in as admin, open Admin, view the private receipt and click **Approve & enrol**.
6. Sign in as the student again, open My learning, open the course and start the lesson video.
7. Test a non-enrolled student: protected playback should be denied.

## 7. Common issues

- **`supabase start` says Docker not found:** expected if Docker is not installed. Do not run this command in the hosted-Supabase workflow.
- **Vite says missing env variables:** check `frontend/.env` and restart `npm run dev`.
- **No courses appear:** add a course and set status to `published`; check the migrations and browser console.
- **Email confirmation blocks login:** confirm the signup email or temporarily adjust confirmation settings in the development Supabase project's Auth settings.
- **Receipt upload denied:** ensure the private `payment-proofs` bucket exists and the Storage policies from the second migration were applied.
- **Video session fails:** confirm Worker `.dev.vars`, the exact allowed origin, R2 binding/bucket, published lesson, object key and active enrollment.
- **Native video cookie in local mode:** localhost is treated as a potentially trustworthy origin by modern browsers, but browser cookie rules vary. For reliable production playback, put the Worker on a same-site HTTPS custom domain such as `media.yourdomain.com` and use the matching frontend origin.
- **CORS:** frontend origin must match `ALLOWED_ORIGIN` exactly, including protocol and port.

## Security notes

- Use a separate Supabase development project, not production.
- Only the public publishable/anon key belongs in the browser.
- Never commit `.env`, `.dev.vars`, service-role keys or R2 API credentials.
- Keep the R2 bucket private. Playback cookies are short-lived, lesson-scoped and not DRM; screen recording cannot be fully prevented.
- This first frontend release provides manual bank-transfer receipt verification. It does not integrate an online payment gateway.
