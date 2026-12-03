# UI/UX Blueprints — Investment Guru LMS

The visual direction should remain consistent with the Investment Guru brand and existing static frontend. The LMS is a separate authenticated product experience.

## Student experience

1. **Authentication:** clean signup/login forms, email verification feedback, password recovery and clear session-expiry handling.
2. **Course catalogue:** course cards with title, thumbnail, level, duration, price/free label and access state.
3. **Course detail:** description, curriculum, instructor information, preview labels and enrolment/subscription CTA.
4. **Learning player:** lesson navigation, protected video player, progress indicator, notes/resources and next/previous lesson controls.
5. **Dashboard:** continue learning, enrolled courses, progress, recent activity and account settings.

## Administrator experience

- Course and module editor with publication status.
- Lesson editor with title, description, preview flag, duration and R2 object key.
- Secure upload workflow that writes videos to the private R2 bucket.
- User, enrolment, subscription and progress management.
- Role-aware navigation; admin-only actions must also be enforced by database RLS and Edge Functions.

## Player and security UX

- Show a clear loading state while the Worker authorises playback.
- Distinguish expired login, no course access, unavailable video and network errors.
- Do not render permanent R2 object URLs in the page or DOM.
- Avoid promising that screen recording is impossible; use optional visible user-specific watermarking as a deterrent.
- For large videos, use an auth-capable player/short-lived playback session rather than downloading the entire MP4 as a Blob.

## Responsive behaviour

- Desktop: curriculum sidebar alongside player.
- Tablet: collapsible curriculum drawer.
- Mobile: player first, lesson list below, large touch targets and sticky lesson navigation.
- Preserve keyboard navigation, captions/transcripts where available, sufficient contrast and reduced-motion preferences.

## UI states to design

- Signed out / signed in.
- Enrolled / not enrolled / subscription expired.
- Preview / locked lesson.
- Loading / playing / buffering / failed playback.
- Empty course list / empty progress.
- Admin / student role.
