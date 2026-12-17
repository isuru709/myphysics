# MyPhysics Stage 1 - 4 Implementation Rules

- Use static Hosting, built-in Firebase Auth and the existing database within Spark quotas. Do not introduce a second database without an actual need.
- No Blaze upgrade, Cloud Functions, Cloud Run, App Hosting, email extension, SMTP/API secret in the browser, or Cloud Storage dependency for exam imports.
- Read XLSX/CSV locally in the browser; store validated data only.
- Enforce database authorization and field validation with Firebase Security Rules, in addition to browser checks.
- Retain existing UI, historical marks, student IDs and privacy rules.
- Record uncertain scoring decisions; question averages must work while final scoring remains unconfirmed.

## Proposed files and schema for Stages 2-4
- `public/js/pages/admin/tests.js`: Extend exam listing and create/edit workflow.
- `public/js/pages/admin/exam-types.js`: Manage reusable exam types.
- `public/js/pages/admin/exam-import.js`: Exam import page with separate controls for each part.
- `public/js/pages/admin/exam-analysis.js`: Per-exam marks, completeness, and question averages.
- `public/js/services/exam-service.js`: Exam types, exams, and DB access.
- `public/js/services/mark-import-service.js`: Preview, validation, imports, and corrections.
- `public/js/services/email-verification-service.js`: Verification extraction.
- `public/js/domain/exam-schema.js`: Contracts for fields and statuses.
- `public/js/domain/marks-validation.js`: Shared validation.
- `public/js/domain/scoring.js`: Pure question-average and confirmed-scoring functions.
- `public/js/utils/spreadsheet.js`: Browser file parsing and template downloads.
- `firestore.rules`: Enforce permissions and validation.
- Schema: 
  - `examTypes` collection (canonical names, active status).
  - Exam records with configured parts, maximum marks.
  - Marks stored per exam/student/part.
  
## Existing Features Flagged
- Profile Photo Uploads: May conflict with Spark if Cloud Storage requires Blaze. The system should gracefully degrade or disable this if Blaze is not active.
