# Stage 1 Audit

## Project Inspection
- **Database**: Firestore. Usage verified in `firebase-config.js` and `admin/tests.js` (`db.collection()`).
- **Hosting**: The root is `public/` as per `firebase.json`.
- **Existing Exam Types**: `main`, `mock`, `unit_paper`, `full_paper`.
- **Mark Shapes**: Stored under `batches/{batch}/tests/{testId}/marks/{studentUid}` with fields `{ studentId, marks, studentName }`.
- **Student Index Fields**: `registrationNo` in `users` collection corresponds to `studentId` in marks.
- **Class/Batch Membership**: Tracked via `alYear` on the user profile and explicitly managed in `batches` collection.
- **Role Enforcement**: Client-side role checking in `auth.js` (`profile.role`), `router.js` guards. Admin uses hardcoded credentials or `admin` role in Firestore.
- **Approval/Banning**: Based on `status` (`approved`, `pending`) and `banned` (boolean) fields on the `users` profile.
- **Result Visibility**: Controlled by `locked` (boolean) flag on test documents.

## Failing Checks
- **Rules Missing**: No `firestore.rules` file found in the project. Requires establishment of a baseline.
- **Verification Flow**: Lacks handling for `mode=verifyEmail` in a custom action URL. Resend functionality exists but action URL handling is incomplete.
- **Profile Photo Upload**: Currently unimplemented or requires Cloud Storage which needs a Blaze plan. Flagged as conflicting with Spark plan constraints.
