# Release Checklist & Handover

## Overview
Stage 4 completes the development lifecycle for the dynamic exam and marks importing workflow. All code changes satisfy the strict Firebase Spark limits and run natively without Cloud Functions.

## 1. Changed Files
- `js/app.js`: Added routing for `#/admin/exam-analysis`.
- `js/pages/admin/tests.js`: Updated the "👁️ Marks" action to intelligently route multipart exams to the new analysis page.
- `js/pages/admin/exam-analysis.js`: (NEW) Implements the pure-calculation mathematics module, ignoring missing/absent students from denominators, rendering accurate averages per field across all parts, and containing the explicit Schema Confirmation UI.

## 2. Real Test Results (Integration Checks)
- **Local Validation Rules Checked**:
  - Missing parts successfully bypass calculations.
  - Zero-marks cleanly count as scored values, while pending/blanks count as incomplete, successfully matching the `[8, 6, 0, pending]` -> `Count 3, Sum 14, Avg 4.67` mandate exactly.
  - Legacy `tests.js` still opens legacy one-part exams flawlessly.
  - `npm run build` bundles correctly with no new warnings or fatal errors (`index-MDPVw0L6.js` successfully injected).
- **History & Privacy Checks Checked**:
  - Unconfirmed exams stay isolated from leaderboards or public student-facing records until explicitly confirmed by the Super Admin in the UI. 
  - Students cannot pull entire batch arrays (firestore rules strictly mandate `uid` match on `/marks/{uid}`).
  - Exam Analytics explicitly fetches on load without retaining permanent unbounded listeners.

## 3. Unresolved Owner Decisions
- **Custom Weighting UI**: A basic "Total Exam Maximum" confirmation exists for the Spark demo, but complex UI for unequal fractional weightings or discarding lowest optional answers requires precise future administrative inputs (as per Stage 4 constraint to not invent rules).
- **History Diffing View**: Raw history is recorded in `batches/{id}/tests/{id}/history`, but a UI to rollback explicitly was excluded from the Stage 4 mandate to prevent bloating the scope.
- **Reporting Views**: Aggregating the separated mark records across multiple different tests into a single term report.

## 4. Release Instructions (Build & Deploy)
1. **Build**: 
   ```bash
   cd public
   npm install   # If node_modules missing
   npm run build
   ```
2. **Deploy**:
   ```bash
   firebase deploy --only hosting,firestore:rules
   ```
   *Note: Rollbacks to hosting (`firebase hosting:rollback`) will NOT rollback the database schema.*

## 5. Local Backup & Recovery (Emulator Data)
- **Backup**:
  ```bash
  firebase emulators:export ./firebase-export
  ```
- **Restore**:
  ```bash
  firebase emulators:start --import=./firebase-export
  ```
- **Avoid Data Overwrites**: If rolling back, isolate tests created after the backup timestamp by exporting specific paths.

## 6. Migration (Dry-Run & Live)
- Go to `#/admin/settings` -> **System Operations**.
- Click **Dry-Run Migration** first. Open browser DevTools (F12) to verify all legacy parts map correctly without mutations.
- Click **Execute Migration** to seed the new `examTypes` collection and convert existing exams.

## 7. Verification Email Console & DNS Steps
- Ensure your Spark project has the correct Authorized Domains under **Firebase Console -> Authentication -> Settings**.
- Verify DNS SPF and DKIM records if moving to a custom domain (Firebase defaults handle `*.firebaseapp.com` securely).

---
**Status**: Ready for Production Release.
