# Project Requirements — Investment Guru LMS

## Goal

Build a responsive learning management system for Investment Guru with student and administrator experiences, course enrolment, subscription entitlements, lesson progress and protected video delivery. The public marketing website remains a separate repository.

## Core features

### Student
- Signup, login, email verification, logout and password recovery through Supabase Auth.
- Browse published courses and view course details.
- Access free previews and courses included in a valid enrolment/subscription.
- Watch protected course lessons delivered from a private Cloudflare R2 bucket through an authenticated Worker.
- Track lesson completion and watched progress.
- View own profile, enrolments and subscription status.

### Administrator
- Manage course, module and lesson metadata.
- Upload videos to private R2 storage and associate object keys with lessons.
- Grant/revoke manual enrolments through trusted server-side operations.
- Review users, enrolments, subscriptions and progress.
- Assign administrator roles only through trusted operator access.

### Platform/security
- Supabase PostgreSQL with RLS on all exposed tables.
- Supabase Edge Functions for privileged operations.
- Cloudflare Worker validates Supabase sessions and streams only RLS-authorised R2 objects.
- No public R2 bucket, permanent public video URL, or secret in browser code.
- Payment access is granted only after verified server-side payment-provider webhooks.

## Non-functional requirements

- Responsive mobile-first layout and accessible controls.
- Clear loading, empty, validation and error states.
- Least-privilege access and auditable admin operations.
- Secrets stored in provider secret managers.
- Rate limits and operational monitoring for video delivery.
- Backups and migration discipline before production.
- Optimised video encodes; add adaptive streaming when traffic/library warrants it.

## Scope and assumptions

This repository provides the backend/database/security foundation and browser integration examples. It does not yet include the complete LMS dashboard UI, a payment-provider integration, a production video transcoding pipeline, or a DRM system. Supabase and Cloudflare free allowances are limited and can change.
