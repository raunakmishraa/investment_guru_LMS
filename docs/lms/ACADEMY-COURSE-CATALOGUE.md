# Academy course catalogue setup

This release adds the public Investment Guru Academy courses using descriptions, learning outcomes, prices and brand assets from the existing public website. The public website repository is used as a read-only reference; all changes are made in this LMS repository.

## Apply the migration

Run `supabase/migrations/202612080001_academy_course_catalogue.sql` in the Supabase SQL Editor after the four existing LMS migrations, or run `supabase db push` against the linked hosted project.

The migration adds course metadata fields, records online/classroom format selections on enrolments and payment requests, and seeds the three currently priced courses plus Intraday Trading as coming soon.

## Fees and formats

The website lists fees of NPR 3,000, NPR 10,000 and NPR 15,000 for the first three courses. It publishes one fee per course, so the LMS currently applies that same fee to either online or physical classroom learning. Change the course fee in Admin if the academy later confirms different pricing by format.

## Course curriculum

The public website provides descriptions and learning outcomes but no complete module/lesson outline or video assets. This migration does not invent lesson titles. An administrator should add approved modules, lessons and R2 video object keys from the Admin workspace.

## Admin workflow

1. Sign in with an account promoted to the `admin` role.
2. Open **Admin → Manage courses**.
3. Add a course or edit its descriptions, outcomes, price, formats, availability and publication status.
4. Use **Manage lessons** to add modules and lessons.
5. Upload MP4 files to the private R2 bucket separately, then enter each object's key in the lesson editor.

## Student workflow

1. Open a published course and review its learning outcomes, fee and available formats.
2. Sign up or sign in and select **Online learning** or **Physical classroom**.
3. For paid courses, upload the bank-transfer receipt. Requests remain pending until an administrator approves them.
4. After approval, online learners can access published lessons. For classroom enrolments, the academy team must provide the confirmed schedule and venue.

Automated class scheduling and email notifications are not implemented by this catalogue migration; they remain future integration / operational tasks.
