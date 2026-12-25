# YCP EduVision REST API Documentation

Base URL: `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <accessToken>`

## Health
- `GET /health` — Service status and `aiDemoMode` / `codingDemoMode` flags.

## Authentication (`/api/auth`)
- `POST /auth/register` — Register a new Student or Teacher account.
- `POST /auth/login` — Authenticate and receive `{ user, accessToken, refreshToken }`.
- `POST /auth/refresh` — Rotate refresh token and issue new access/refresh tokens.
- `POST /auth/logout` — Revoke refresh token.
- `POST /auth/forgot-password` — Generate password reset token.
- `POST /auth/reset-password` — Reset password with token.
- `GET /auth/me` — Get current authenticated user profile.
- `PATCH /auth/me` — Update current user's name, phone, or avatar URL.

## Module 1: College Management (`/api/college`)
- `GET /college/dashboard/student` — Student overview, enrollments, upcoming classes, announcements.
- `GET /college/dashboard/teacher` — Teacher overview, assigned subjects, pending AI reviews.
- `GET /college/academic-records` — Student CGPA, attendance, and semester grades.
- `GET /college/departments` | `POST /college/departments` (Admin)
- `GET /college/courses`
- `GET /college/subjects` | `POST /college/subjects` (Teacher/Admin)
- `GET /college/classes` | `POST /college/classes` (Teacher/Admin)
- `GET /college/announcements` | `POST /college/announcements` | `DELETE /college/announcements/:id`

## Module 2: AI Handwritten Answer Evaluation (`/api/evaluations`)
- `GET /evaluations/assessments` — List assessments (reference answers stripped for students).
- `POST /evaluations/assessments` (Teacher/Admin) — Create assessment with questions, rubrics & reference answers.
- `POST /evaluations/submissions` (Student, `multipart/form-data` `file`) — Upload JPG/PNG/PDF, run OCR + AI evaluation.
- `GET /evaluations/submissions` — List submissions scoped by role.
- `GET /evaluations/submissions/:id` — Detailed view with image URL, OCR text, AI breakdown & teacher review.
- `POST /evaluations/submissions/:id/review` (Teacher/Admin) — Approve, modify, or reject AI marks and publish.

## Module 3: Online Coding Examination (`/api/coding`)
- `GET /coding/exams` — List coding exams.
- `GET /coding/exams/:id` — Exam & questions (`isHidden: true` test cases are never returned to students).
- `POST /coding/exams` (Teacher/Admin) — Create coding exam with sample and hidden test cases.
- `POST /coding/run` — Run custom stdin via Judge0.
- `POST /coding/submit` (Student) — Evaluate against all test cases on backend and persist score.
- `GET /coding/submissions` — Submission history scoped by role.

## Module 4: Student Marketplace (`/api/marketplace`)
- `GET /marketplace/categories` — List product categories.
- `GET /marketplace/listings` — Search, filter, sort, paginate listings.
- `GET /marketplace/listings/:id` — Listing detail + seller info.
- `POST /marketplace/listings` — Create listing with up to 4 images.
- `PATCH /marketplace/listings/:id` — Update own listing.
- `DELETE /marketplace/listings/:id` — Soft-remove own listing.
- `GET /marketplace/wishlist` | `POST /marketplace/listings/:id/wishlist` — Wishlist management.
- `POST /marketplace/listings/:id/report` — Report listing to admins.

## Administration & Notifications (`/api`)
- `GET /notifications` | `PATCH /notifications/:id/read` | `PATCH /notifications/read-all`
- `GET /admin/overview` (Admin)
- `GET /admin/users` | `PATCH /admin/users/:id` (Admin)
- `GET /admin/reports` | `PATCH /admin/reports/:id` (Admin)
- `GET /admin/audit-logs` (Admin)
