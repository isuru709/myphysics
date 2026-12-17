# MyPhysics Antigravity prompts for Firebase Spark

This guide updates the existing MyPhysics platform in four stages. It follows MyPhysics_Exam_Management_Requirements.docx and the additional requirement to stay on Firebase's free Spark plan without a billing upgrade. Run one stage at a time in Antigravity with the existing repository open. Attach the requirements document and this guide, or place them in a non-public docs folder.

The supplied project tree shows JavaScript, Vite and Firebase configuration. It does not establish whether the database is Firestore or Realtime Database, how roles are secured, or how Hosting is configured. Stage 1 must inspect those facts before choosing file locations or database operations. These prompts are an implementation brief; the repository, live email headers and DNS have not been inspected here.

## Four stage plan

| Stage | Work | Completion evidence |
| --- | --- | --- |
| 1 | Inspect the app, establish the Spark-compatible approach, repair verification flow and prepare sender configuration | Working verification flow, access-control baseline, documented email checks and unresolved external settings |
| 2 | Dynamic exam types, exam configuration, protected data model and historical migration | Four old types preserved, new types available immediately, seven part combinations, database rule tests |
| 3 | Browser-based Excel/CSV templates, separate imports, corrections and history | Correct student matching, preview validation, repeat-safe updates and tested interruption/conflict handling |
| 4 | Question analysis, confirmed scoring, integration checks and release preparation | Correct averages and counts, privacy checks, legacy compatibility and a Spark-only release procedure |

## Free plan design

Use static Firebase Hosting, Firebase Authentication and the app's existing Firebase database within its free quota. Parse selected spreadsheets locally in the administrator's browser. Save structured marks and compact history records, not the original spreadsheets. Generate download templates locally as browser downloads.

Cloud Functions deployment requires Blaze. Cloud Storage for Firebase also requires Blaze under the current product requirements. The new exam features must not depend on either service, Firebase App Hosting, a hosted Node server, an SMTP server, or a paid email extension. A product offering some no-cost usage on Blaze does not satisfy this project's no-billing requirement. See the official references at the end.

Use the Firebase Web SDK for built-in verification emails. Improve the action handler and the sender settings available in the actual project. DNS and authentication checks can improve delivery, but cannot guarantee inbox placement. A frontend resend timer is a usability feature, not secure rate limiting; Firebase's own email limits and abuse controls still apply.

Firebase Security Rules provide database-side authorization and validation. Browser checks improve the preview but are not the security boundary. Rule design must account for the real database's capabilities and limits. Do not present local JavaScript validation as server enforcement.

For larger imports, validate the whole preview before writing, then save tested, bounded transactions with accurate progress and safe retry. A sequence of transactions is not one atomic file import: if interrupted, show the committed portion and support recovery. Respect Firestore rule lookup limits if Firestore is used.

## Suggested file changes

Paths below follow the supplied tree. Antigravity must first inspect Vite's root, publicDir and Hosting's deployed directory. A folder named public in this tree may be the project root; do not move it or assume its contents are Vite static assets. Prefer equivalent existing modules over duplicates.

| Path or location | Purpose |
| --- | --- |
| public/js/pages/admin/tests.js | Extend the existing exam listing and create/edit workflow |
| public/js/pages/admin/exam-types.js | Add, rename and deactivate reusable exam types |
| public/js/pages/admin/exam-import.js | One exam import page with separate controls for each enabled part |
| public/js/pages/admin/exam-analysis.js | Per-exam marks, completeness and question averages |
| public/js/services/exam-service.js | Exam types, exams and database access |
| public/js/services/mark-import-service.js | Preview, revision checks, imports and corrections |
| public/js/services/email-verification-service.js | Existing Firebase verification send/reload behavior, if extraction is useful |
| public/js/domain/exam-schema.js | Part codes, field names, configuration and status contracts |
| public/js/domain/marks-validation.js | Shared import and mark validation |
| public/js/domain/scoring.js | Pure question-average and confirmed-scoring functions |
| public/js/utils/spreadsheet.js | Browser file parsing and template downloads |
| public/js/pages/verify-email.js | Repair the existing verification page and action handler |
| public/js/auth.js, router.js and layout.js | Integrate state, routes, guards and navigation |
| public/js/pages/student/marks.js | Maintain compatibility with existing student result visibility |
| public/js/pages/admin/rankings.js and student/leaderboard.js | Preserve legacy behavior; exclude new results with unconfirmed scoring |
| firebase.json at the actual configuration root | Hosting and emulator configuration; preserve existing routes |
| firestore.rules and firestore.indexes.json OR database.rules.json | Rules and indexes for the database actually used |
| tests/ outside the deployed assets | Focused calculation, import and emulator tests |
| docs/ outside the deployed assets | Progress, decisions, migration, email setup and release instructions |

No new backend folder is required for this plan. Keep backups, test data containing personal information, credentials and operational documents outside the published build.

## Stage 1 prompt

Copy the following prompt into Antigravity first.

```text
Implement Stage 1 only for my existing MyPhysics platform. Read MyPhysics_Exam_Management_Requirements.docx and inspect the repository. Keep the current JavaScript/Vite layout and working features. My project must remain on Firebase's free Spark plan with no billing account or paid service dependency.

Do the work, verify it, and produce a completion report. Do not stop after giving a plan. Work locally and in emulators; prepare production changes for review without deploying or sending test emails to students.

1. Inspect before editing
Read package.json, vite.config.js, firebase.json if present, firebase-config.js, auth.js, store.js, router.js, layout.js, register.js, login.js, verify-email.js, admin/tests.js and the current rules. Locate the actual build and Hosting roots. Identify Firestore versus Realtime Database, the four existing exam types, stored exam/mark shapes, student index fields, class/batch membership, role enforcement, account approval/banning, and result visibility.
Do not infer Firestore from firebase-config.js alone. Report existing failing checks separately from new regressions. Preserve uncommitted work.

2. Record the implementation constraints
Create docs/MYPHYSICS_RULES.md, docs/MYPHYSICS_PROGRESS.md and docs/STAGE_1_AUDIT.md outside deployed assets. Record these rules for all four stages:
- Use static Hosting, built-in Firebase Auth and the existing database within Spark quotas. Do not introduce a second database without an actual need.
- No Blaze upgrade, Cloud Functions, Cloud Run, App Hosting, email extension, SMTP/API secret in the browser, or Cloud Storage dependency for exam imports.
- Read XLSX/CSV locally in the browser; store validated data only.
- Enforce database authorization and field validation with Firebase Security Rules, in addition to browser checks.
- Retain existing UI, historical marks, student IDs and privacy rules.
- Record uncertain scoring decisions; question averages must work while final scoring remains unconfirmed.
List the proposed files and schema for Stages 2-4. Flag any existing feature whose dependencies conflict with Spark without deleting it.

3. Fix the email-verification flow
Trace registration, sendEmailVerification and the current action handler. Reuse Firebase's built-in sender. Send once after successful registration; provide deliberate resend with a visible cooldown, loading/error states and useful quota/network messages. Avoid duplicate automatic sends on rerenders, route changes or reloads. Do not describe the browser cooldown as a secure rate limiter.
Use the actual production domain, myphysics.lk if confirmed, and an allowed HTTPS continuation URL. Make the verification handler work with the existing router, including direct navigation, query parameters and Hosting rewrites. For mode=verifyEmail, apply the Firebase action code. Handle invalid, expired, reused and missing codes. Do not break password-reset or other email actions by changing a shared action URL; handle or safely route their supported modes too.
Allow the link to complete when the user is signed out or uses another browser. After verification, reload the signed-in user when relevant, refresh the ID token, and re-evaluate access. Do not sign in a different user or grant access to the wrong account. Preserve admin approval, selected batch and banned-account checks. Never set emailVerified=true in a profile as proof of verification; rely on Firebase Auth and its verified token claim where access requires it. Keep verification codes out of logs and analytics.

4. Prepare the free-plan email-delivery corrections
Create docs/EMAIL_VERIFICATION_SETUP.md. Identify what can be changed in code and what needs the owner in Firebase Console or DNS. Check the public-facing app name, available sender/template fields, authorized domains, action URL and current sender domain. Do not promise custom HTML editing for Firebase's verification email body.
If custom sender-domain configuration is available without a billing upgrade, give its exact owner steps and use only DNS values supplied by Firebase. Inspect a redacted delivered email's Authentication-Results when available. Check SPF, DKIM and DMARC alignment for the actual sending domain. Preserve existing legitimate mail settings; do not invent DNS values, add a second SPF record, or claim that changing authDomain fixes the sender. If the sender remains Firebase-owned, explain which settings the owner cannot control.
Do not guarantee inbox placement or mark the spam issue fixed without live evidence. If console access, headers or DNS values are unavailable, finish the code and mark those checks NEEDS_OWNER_ACTION. Prepare a small manual Gmail/Outlook test using owner-controlled accounts; do not send emails to other people.

5. Establish the access-control baseline
Preserve the current role model. Prevent users from changing their own role, approval, ban status or exam access. Router guards alone are insufficient. Verify the existing database rules; make compatible, focused fixes with emulator coverage. Do not assume every admin or teacher is the Super Admin. Do not grant new tutor permissions until the role decision is confirmed. Preserve password reset, login and existing account states.

6. Verify and report
Run the existing build and relevant tests. Exercise the verification flow, direct callback navigation, resend behavior, invalid links, account states and unauthorized database access. Emulators do not prove real email delivery: label that verification separately.
Update MYPHYSICS_PROGRESS.md with changed files, exact commands and real outcomes, blockers and owner actions. Finish with Stage 1 status, what works, what remains unverified, and readiness for Stage 2. Stop after Stage 1.
```

## Stage 2 prompt

Run after Stage 1's local foundation is usable. An unresolved live email or DNS check does not block independent exam implementation.

```text
Implement Stage 2 only: dynamic exam types, exam setup, protected database structure and safe historical migration. Read the original requirements, docs/MYPHYSICS_RULES.md, STAGE_1_AUDIT.md and MYPHYSICS_PROGRESS.md. Honor Firebase Spark with no billing upgrade. Use the database and paths confirmed in Stage 1.

1. Add reusable exam types
Create or extend a Super Admin Manage Exam Types screen. Store stable type IDs, display name, canonical name, active status and display order. Support create, rename and deactivate. Reject empty names and case-insensitive duplicates after trimming. Make uniqueness race-safe with database-enforced canonical-name reservations or an equivalent design; a browser query before saving is not enough. Prove this with concurrent tests.
Replace every relevant hardcoded dropdown and filter with the shared database source. New active types must appear immediately and after reload without deployment. Renaming must retain exam links. Inactive types remain readable/filterable for history but cannot be assigned to new exams. Allow editing unrelated fields on an old exam whose type is inactive. Prevent deletion of linked types; using deactivate-only is acceptable.

2. Extend exam setup
Reuse admin/tests.js and the existing navigation. Keep type, title, exam date and class/batch. Add independent MCQ, Structured Essay and Essay checkboxes. Support all seven nonempty combinations; reject none in both UI and rules. Exams of the same type may use different parts.
Configure these exact fields for enabled parts:
- MCQ: mcq_marks, one total.
- Structured Essay: Q1, Q2, Q3, Q4.
- Essay: Q5, Q6, Q7, Q8, Q9_A, Q9_B, Q10_A, Q10_B.
Display the underscore A/B codes as Q9(A), Q9(B), Q10(A), Q10(B). Keep them separate in storage. Require positive maximum marks before importing; permit valid decimals. Do not derive maxima from illustrative sample values.
Support per-exam compulsory/optional fields, question-selection counts and grouping metadata. Provide an explicit unconfirmed marking-scheme state. Do not assume that A/B means both answers, alternatives, or best marks. Do not invent Essay selection, excess-answer handling, weights or absence policy. Preserve unfinished choices as unconfirmed; allow question-level work once field maxima are set, while disabling dependent totals.

3. Implement a bounded data model
Preserve existing student IDs and treat index numbers as strings scoped to class/batch. Use stable exam IDs. Store all 13 possible numeric fields individually with their statuses, without inventing legacy question details.
Prefer a bounded record per exam/student/part containing the fixed question fields, if suitable for the existing database. This can reduce reads and still gives one logical result per exam/student/question. Use deterministic keys or equivalent enforced uniqueness. Do not put the entire class into one ever-growing document or store original spreadsheet bytes.
Plan explicit revisions, editor UID, database timestamps, schema/config versions, import identifiers and protected history. Choose a scheme that makes result changes and their history atomically verifiable by rules. Define how immutable history or transaction-linked before/after records prove changes; do not call arbitrary client-submitted log text a trustworthy audit trail.
Keep cohort membership reliable for matching and missing-result counts. Preserve historical enrollment where available; document the cohort basis where it is not. A later student transfer must not silently rewrite historical statistics.

4. Enforce permissions and validation
Add rules for the actual database, with default-deny access for the new data. Enforce the existing trusted Super Admin role, exam/batch relationships, allowed fields, immutable IDs, valid enabled parts, positive maxima, valid numeric/status combinations and protected revisions/history. Students cannot write marks, read other students' private results, or query all raw results. Keep existing publication/visibility checks.
If existing tutor assignment permissions are confirmed, allow only agreed configuration actions for assigned exams. Do not grant teachers mark imports/corrections merely because they can choose a scheme. Otherwise Super Admin records the tutor's choices.
Protect metadata used by these checks from client self-escalation. Test SDK writes that bypass the UI. For Firestore, ensure queries satisfy rules and account for rule document lookups and indexes.

5. Preserve and migrate old data
Discover the actual four fixed names and migrate them idempotently into type records. Do not invent replacement names. Prepare an authenticated Super Admin migration with dry run, before/after counts and an application-level JSON backup of touched records. Use Spark-compatible local downloads; do not require managed database export to Cloud Storage. Keep backup files outside Hosting and version control.
Link old exams to stable type IDs without replacing their IDs or marks. Retain totals-only records and label question details unavailable. Keep legacy views functional while the new data is introduced. Do not run a live migration merely to complete this stage; rehearse with representative local data and provide the reviewed production procedure.
After results exist, freeze scoring configuration against casual edits. Prepare an explicit versioned revision and impact-preview workflow for changing maxima, included parts or selection rules. The previous scheme and marks must remain recoverable. Never silently recalculate or discard data.

6. Verify and report
Test type persistence/rename/deactivation, concurrent duplicate rejection, seven combinations, no-part rejection, positive decimal maxima, unauthorized writes, legacy totals and migration reruns. Run the build. Update MYPHYSICS_PROGRESS.md with files, commands, real outcomes and open scoring/role decisions. Stop after Stage 2; do not implement spreadsheet import or claim unconfirmed scoring works.
```

## Stage 3 prompt

```text
Implement Stage 3 only: separate browser-based marks imports, templates, corrections and reliable history. Read the original requirements and the project's rules/progress files. Use the existing database and UI. Stay on Firebase Spark; no Cloud Storage, Cloud Functions or server dependency.

1. Create three import formats
Show a separate upload control and downloadable XLSX/CSV template for each enabled part of the selected exam. Parse files locally using an existing suitable library or a maintained browser-compatible library with a pinned version. Lazy-load the parser on the import page. Inspect official package documentation before introducing it.
Required header sets:
MCQ: index_number,mcq_marks
Structured Essay: index_number,Q1,Q2,Q3,Q4
Essay: index_number,Q5,Q6,Q7,Q8,Q9_A,Q9_B,Q10_A,Q10_B
Use a text-formatted Excel index column. Explain that CSV opened/resaved in Excel may lose zeros unless imported as text; prefer XLSX for Excel users. If a source already lost zeros, do not guess or pad automatically. Reject spreadsheet formulas in index/mark cells; never execute imported content. Use safe text rendering and impose documented file/row limits suitable for the browser and database.

2. Build complete preview validation
Before any marks are saved, show selected exam and part, row number, original index string, matched student name, old values, proposed values, statuses, and errors/warnings. Match by exact text index inside the exam's class/batch, then save the existing student ID. Never match by row order or create students from a marks sheet.
Reject unknown, duplicate or ambiguous student indexes, repeated rows, missing or duplicated required headers, nonnumeric/nonfinite values, negative marks and marks above configured maxima. Numeric text may be parsed strictly; do not accept partial numbers such as 8abc. Blank and zero must stay different. Allow header reordering. Require explicit mapping or exclusion for extra columns. Show each error's row, index, column and reason.
Validate the entire preview and block saving while any error or unresolved mapping exists. Show a clear confirmation before writing. Changes to exam, part, file, mapping or schema revision invalidate the preview. Load only the relevant roster and current results, caching within the session rather than querying the whole database per row.

3. Implement explicit result states
Store marks and statuses separately. A scored result has a finite numeric value, including zero. Pending has no scored value. Absent represents absence for the part consistently. Optional not-attempted answers have no scored value. A required unanswered answer that is graded zero must be explicitly recorded as scored 0.
Provide status selection in the review/correction UI. If status columns or codes are supported in templates, document their syntax. Reject incompatible mark/status combinations. For a new record, blank is pending; during reimport, blank means preserve the existing value by default. Omitting a student also preserves their result. Changing a saved value to pending/absent/not-attempted must be an explicit reviewed action, never an accidental blank overwrite.

4. Save safely within free-plan limits
Use the exam/student/part keys from Stage 2. Permit parts in any order and on different days. Reimporting the same data creates no duplicate results or unnecessary writes. Never change another part while importing one part. Show existing and replacement values for every overwrite, and added/updated/unchanged counts afterward.
Bind the confirmed preview to result revisions and the exam configuration revision. Recheck those revisions, authorization and roster eligibility in each transaction. Reject a stale preview after another correction or scheme change and require review of the differences. Keep result changes, corresponding history and relevant progress records consistent in the same supported atomic operation. Rules must validate the accepted data; bypassing JavaScript must not bypass mark limits or permissions.
Validate all rows before starting, then use a tested transaction size compatible with database request, payload and rule-lookup limits. Do not assume a maximum write count is the only limit. In Firestore, measure rule reads with the emulator. Keep transaction callbacks retry-safe with no duplicate side effects.
For imports needing multiple transactions, record job/chunk identity and confirmed progress. Clearly display running, complete, interrupted or conflict states and saved/remaining counts. A multi-transaction import is not globally atomic. On network failure, permission failure or quota exhaustion, stop accurately and allow a safe resume. A retry must not replay a committed chunk over a later manual correction. Require reselecting and validating the same file/hash after refresh if needed; never store raw files in Firestore or Hosting. Keep private data out of persistent browser caches unless the existing app has an appropriate policy.

5. Add corrections and history
Permit authorized individual field corrections and an explicit clear-to-pending action. Require a review for destructive changes. Use the same validation, revision checks and database-side authorization as imports. Keep immutable history containing actor UID, database time, exam, student, part, affected fields, before/after values, reason where provided and import ID if applicable.
Record the source filename, content hash and row counts as import metadata. State that the original spreadsheet is retained by the administrator, not uploaded to cloud file storage. Avoid duplicating whole rosters or unchanged values in every log entry. Prevent ordinary clients from altering or deleting history.

6. Verify and report
Use local fixtures for 00123 and 00124 in different row orders across three files; decimal marks; zero; pending; absent; optional unanswered; duplicate/unknown indexes; missing/extra/duplicate/reordered columns; invalid values; and disabled parts. Check repeat imports, blank-preserve behavior, cross-part preservation, explicit clear, direct unauthorized SDK writes, stale previews, interrupted commits and safe resume. Test transaction/rule limits and audit consistency.
Run the build. Update progress with actual test evidence, chosen import limits, database-operation estimates and any live-only checks. Stop after Stage 3.
```

## Stage 4 prompt

```text
Implement Stage 4 only: per-exam analysis, confirmed scoring, integration checks and a release procedure. Read the original requirements, MYPHYSICS_RULES.md and the previous stage reports. Stay on Firebase Spark, reuse the current interface, and preserve historical and student-privacy behavior.

1. Build the required exam analysis
Show type, title, date, class/batch, enabled parts, import progress, missing results and the student marks table. Show only included parts. Distinguish imported, partially imported, pending and not included; one imported student does not mean the entire part is complete.
Show one MCQ-total average, four Structured Essay averages, and eight Essay field averages for enabled parts. Keep Q9(A), Q9(B), Q10(A) and Q10(B) separate. For each field show maximum, average raw mark, average percentage, scored count, pending/missing count, absent count and optional unanswered count. Derive missing counts from the exam's eligible roster, including students with no result record.

2. Implement and test the mathematics
Use a pure calculation module. Include only valid scored numeric values, including 0. Exclude pending, absent and optional not-attempted records. Label the result Average of scored answers.
averageRaw = sum of scored marks / number of scored marks
averagePercentage = averageRaw / configured field maximum * 100
Use stored precision and round only display values, normally to two decimals. When scored count is zero, show No marks available; do not show 0 or NaN.
Mandatory fixture: Q1 maximum 10, values 8, 6, 0 and one pending blank => scored count 3, sum 14, raw average 4.67 and percentage 46.67%. Show the pending count separately. Explain briefly that optional questions may represent different student groups and cannot automatically be compared as difficulty measures.
Compute from authorized saved marks and the complete intended cohort, not only the visible table page. If fetching pages for analysis, show loading/progress until complete. Do not label a partial dataset as the full-exam average. Refresh after successful imports/corrections and support a manual refresh; avoid permanent broad listeners or per-cell database queries.

3. Handle final scores only when confirmed
Keep per-question analysis operational even if final scoring is unconfirmed. Activate new part totals/overall percentages only when the Super Admin or tutor has explicitly confirmed required maxima, compulsory/optional questions, question count, Q9/Q10 A/B semantics, excess-answer treatment, weights/common scale and absence policy.
Build supported configurations and an explicit confirmation UI; defaults must not masquerade as approved choices. Do not automatically sum all eight Essay columns, choose the highest answers, impose equal weights or invent rules. Reject internally inconsistent configurations. Pending marks needed by the selected scheme keep the student's result incomplete. Disabled parts never count as missing or enter a denominator.
For a confirmed common-scale scheme, use counted marks divided by the maximum obtainable under the same choices. For a confirmed weighted scheme, use normalized part scores and the configured weights. An overall exam average uses complete eligible student results with a displayed count, never a sum of averages from different student groups. Preserve existing historical calculations as legacy behavior rather than silently recalculating them.
Finish and test the versioned scoring revision workflow: preview affected results, invalid marks and denominator changes; retain the old scheme and history; require explicit confirmation; prevent imports from silently crossing revisions. If the owner has not confirmed a scheme, mark only final scoring pending, not the whole release.

4. Integrate safely and control quota use
Connect exam types, tests, imports and analysis in the existing router/navigation. Keep responsive forms/tables and useful empty/error/loading states. Maintain approved student views, rankings and leaderboards. Exclude new unconfirmed/incomplete scores from legacy ranking calculations. Do not add new public result pages, charts, parent features, individual-MCQ analytics or report exports: the brief lists these separately as optional work.
Keep raw class-wide results and import history restricted to authorized roles. Do not give students access to all raw marks to calculate averages locally. Keep derived browser calculations out of trusted authorization decisions. Remove unused listeners when leaving pages; cache configuration appropriately, paginate views and batch data fetches. Estimate reads/writes including history and rule reads for a representative class, and document remaining Spark quota risks. Do not promise unlimited usage or automatic scaling on a fixed free quota.

5. Complete focused integration checks
Run the build and relevant tests for all requirements: four existing types plus a new persisted type; rename/deactivate; all seven part combinations; reordered files and preserved leading zeros; every validation error; zero/status math; no-marks state; eight separate Essay fields; repeat imports; preserved other parts; stale-preview rejection; interrupted import recovery; updates refreshing analysis; historical totals and migration reruns; verified/approved/banned access; student privacy; tutor assignments if enabled; and direct unauthorized database requests.
Rehearse the backup, migration and recovery procedures in the emulator with representative legacy fixtures. Confirm local backup/restore preserves IDs, marks, rules-relevant metadata and scheme versions. Do not run tests against production student data.
For email, report code-flow tests separately from live inbox/DNS evidence. A simulated send or a resolved SDK call does not prove inbox delivery. List unperformed live tests honestly.

6. Prepare the release handover
Update MYPHYSICS_PROGRESS.md and create docs/RELEASE_CHECKLIST.md with changed files, real test results, unresolved owner decisions, exact build/deploy commands for this repository, necessary rules/index steps, dry-run migration and local backup/restore instructions, and verification-email console/DNS steps.
Make the release order compatible with old and new clients; wait for required indexes before their queries are used. Keep production changes reviewable. Hosting rollback does not roll back database data or rules: document their separate recovery steps and how to avoid overwriting marks entered after the backup. Do not publish the site, modify production data, upgrade billing or send emails to students as part of this prompt.
Finish with a short Stage 4 report: completed features, verified checks, remaining owner actions and readiness for release. Do not claim all checks passed when some were not run.
```

## Decisions that remain with the owner

These details were intentionally left open in the requirements. They do not prevent exam-type management, separate imports or question averages.

| Decision | Safe implementation while awaiting confirmation |
| --- | --- |
| Maximum for MCQ and each question/subpart | Require the administrator to enter positive values before importing |
| Compulsory/optional questions and number of Essay answers | Save as unconfirmed; keep final scoring disabled |
| Whether Q9 A/B and Q10 A/B are both required or alternatives | Preserve all four fields independently |
| Which excess answers count | Do not choose automatically |
| Combined-score scale, part weights and absent-part policy | Show question statistics; do not publish an invented total |
| Tutor account and assigned-exam permissions | Retain existing confirmed rights; otherwise Super Admin records the tutor's choices |
| Sender configuration and inbox behavior | Complete the code; label DNS, console and real-inbox checks separately |

## Official implementation references

Checked on 26 September 2026. Recheck current product limits when implementing. These sources establish platform behavior; they do not establish the configuration of the user's project.

- [Firebase pricing plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) — Spark scope and usage limits.
- [Cloud Functions getting started](https://firebase.google.com/docs/functions/get-started) — deployed functions require Blaze.
- [Cloud Storage billing changes](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) — current Blaze requirement for Cloud Storage for Firebase.
- [Firebase account-management email customization](https://support.google.com/firebase/answer/7000714?hl=en) — supported sender fields, action URL and custom sender-domain setup; the verification body is not offered the same editing as password-reset messages.
- [Custom email action handlers](https://firebase.google.com/docs/auth/custom-email-handler) — action modes and applying verification codes in a web handler.
- [Firebase Authentication limits](https://firebase.google.com/docs/auth/limits) — service quotas and anti-abuse limits; do not confuse verification emails with passwordless email sign-in.
- [Gmail sender guidelines](https://support.google.com/mail/answer/81126?hl=en) — sender authentication, alignment and delivery practices.
- [Firestore rule conditions](https://firebase.google.com/docs/firestore/security/rules-conditions) — database-side checks and lookup limits.
- [Firestore transactions and batched writes](https://firebase.google.com/docs/firestore/manage-data/transactions) — atomicity, retries and security-rule evaluation constraints.
