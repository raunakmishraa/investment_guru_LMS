# Investment Guru — Public Website + LMS

The existing public-facing website remains a framework-free HTML/CSS/JavaScript experience. The LMS is being developed as a separate Django application for deployment on a dedicated subdomain.

## Public website
- HTML5, CSS3, JavaScript + jQuery
- GSAP + ScrollTrigger, Lenis and AOS (CDN)
- Pages: home, about, trainings, enrollment, consultation and contact
- Preserve the existing Investment Guru branding and visual design.

Run the public website locally:
```bash
python -m http.server 8000
```
Open `http://localhost:8000/`.

## LMS backend
The Django REST API lives in `backend/`. See [backend setup and API documentation](backend/README.md).

Initial local setup:
```bash
cd backend
cp .env.example .env
# Replace DJANGO_SECRET_KEY with a locally generated secret.
docker compose up --build
```
The API listens on `http://localhost:8001`. Health check: `/health/`; Django admin: `/admin/`.

## Deployment direction
- Existing public site: keep its current host and design.
- Learner portal/API: deploy separately to the agreed LMS subdomain (proposed example: `learn.investmentguru.com.np`).
- Public website links to the LMS; course and enrollment data is served by the versioned Django API.
- PostgreSQL is the production database.
- Payment evidence and course resources must use private object storage.
- Course videos use managed private video hosting with signed playback.
- Email verification and transactional email are required before public launch.

The example domain is provisional. Configure DNS, TLS, allowed hosts, CORS and CSRF origins only after the production hostname is confirmed.

## Project documentation
The detailed project blueprint is in [docs/lms/](docs/lms/):
- Technical Requirements
- Project Requirements
- UI/UX Blueprints
- Backend Schema
- App Flow

## Current implementation status
Foundation phase started: Django project configuration, PostgreSQL development Compose setup, custom email-based user model, starter authentication/profile endpoints, health endpoint and app boundaries are committed. Email verification, course management, enrollment, manual payment verification, physical logistics, managed-video integration and learner/admin interfaces remain planned implementation phases.
