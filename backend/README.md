# Investment Guru LMS Backend

Django REST API for the Investment Guru learning platform. The public marketing website remains a separate static site; the learner/admin application is intended to be deployed at a dedicated LMS subdomain and connected to the public site through the versioned API.

## Local development

1. Install Python 3.12+ and Docker Compose.
2. From this directory, copy `.env.example` to `.env` and replace `DJANGO_SECRET_KEY` with a locally generated secret.
3. Start the services: `docker compose up --build`.
4. In another terminal, create the first admin: `docker compose exec web python manage.py createsuperuser`.
5. API health: `http://localhost:8001/health/`; Django admin: `http://localhost:8001/admin/`.

The Compose configuration is for local development only. Replace its database password, secret handling, storage, email and deployment settings before production.

## Initial API

- `GET /health/` — application/database readiness.
- `POST /api/v1/auth/register/` — create an unverified learner account.
- `POST /api/v1/auth/login/` — obtain JWT access/refresh tokens (email must be verified).
- `POST /api/v1/auth/token/refresh/` — refresh access token.
- `POST /api/v1/auth/logout/` — blacklist a refresh token.
- `GET/PATCH /api/v1/me/` — authenticated learner profile.
- `GET /api/v1/courses/` — catalogue placeholder until the course-management phase.

Registration deliberately does not grant course access. Email verification, course offerings, enrollment, manual payment review and learning authorization are subsequent implementation phases.

## Subdomain deployment

Deploy this backend and learner/admin frontend behind HTTPS at the chosen LMS subdomain (for example, `learn.example.com`). Configure the existing public site to link to that host. Set exact production `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`; do not use wildcard origins. Use a production PostgreSQL service, private object storage and managed video provider. Configure a secure secret manager and transactional email service.

## Security notes

- Never commit `.env`, production credentials or payment account secrets.
- Use HTTPS, short-lived access tokens and secure refresh-token handling in the frontend.
- Production payment evidence and course assets must use private object storage; do not serve them from Django's public media directory.
- Configure email verification before enabling learner enrollment.
- Run migrations and automated tests as part of deployment.
