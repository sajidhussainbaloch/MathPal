# MathPal — Progress

> **Stack update — Cloudflare migration (December 2026):** Supabase has been fully removed. The backend now runs as a single Cloudflare Worker (`worker/`) with a Cloudflare D1 database (`migrations/`), deployed with Wrangler (`wrangler.toml`, `npm run cf:setup`, `npm run deploy`). Auth uses PBKDF2 password hashing + HttpOnly session cookies; Edge Functions were ported to `/api/*` routes; weekly reports run via a Cloudflare Cron Trigger. The frontend pages were rewired to `src/lib/api.js` and redesigned. See `README.md` for the current setup/deploy guide. The phase notes below are the historical Supabase-era build log.

## Phase 1: Foundation + column addition — done

**Built**

- Vite + React 18 + Tailwind + React Router + TanStack Query scaffold (plain JS, no TypeScript).
- `src/lib/nextCursor.js` — pure cursor/value-update function shared by every column layout, fully unit tested (digit, backspace, arrow, tap-to-focus; addition's units → carry → tens → carry → hundreds order).
- `src/features/practice/layouts/addition.js` — builds the box layout for a column-addition question (data-driven, `alwaysAskCarry` setting supported).
- `src/features/practice/generators/addition.js` — generates addition questions and the correct value for every box; answers are always computed by code, unit tested for range and correctness.
- `useColumnEntry` hook + `ColumnQuestion`, `AnswerBox`, `CarryBox`, `NumberPad` components. Keyboard and on-screen-pad both drive the same `nextCursor` events. Boxes glow when active, turn green/amber (never red) after grading.
- React Testing Library test confirms typing a digit moves focus box-to-box, backspace-on-empty moves back, and grading colors apply correctly.
- Supabase migration (`supabase/migrations/20261219000000_init.sql`): all core tables from the spec (`profiles`, `students`, `strands`, `skills`, `skill_prerequisites`, `sessions`, `questions`, `attempts`, `skill_mastery`, `error_patterns`, `ai_reports`), RLS enabled on every one, an `owns_student()` helper, and a `record_attempt()` Postgres function that inserts the attempt and updates `skill_mastery` in one transaction (counts-based mastery for now — the full adaptive weighting is Phase 3).
- `supabase/seed.sql` with strands 1–5 and the addition skill (parent/student demo rows are commented out — see "Known issues").
- Edge Functions (`supabase/functions/`): `student-login` (verifies a salted-SHA-256 PIN), `create-student` (parent creates a child profile, PIN hashed server-side), `submit-attempt` (re-grades the answer server-side against the stored `questions.correct_answer`, never trusts the client, then calls `record_attempt`).
- Pages: `Login` (Supabase Auth email/password), `ProfilePicker` (avatar + PIN, "Add child" form), `Home`, `Practice` (creates a session + question row, renders `ColumnQuestion`, posts to `submit-attempt`, shows kind feedback and a "Next question" button).

**Tests & lint**

- `npm run test` — 23/23 passing (`nextCursor`, addition layout, addition generator, `ColumnQuestion` RTL).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.

**Known issues / not yet done**

- **No local Supabase instance was run against.** This machine has no Docker, so `supabase start` (local Postgres) isn't available, and the Supabase CLI isn't installed yet either (verified only via `npx supabase@latest --version`). The migration, RLS policies and Edge Functions are written and reviewed but **not yet executed against a real database** — do this next:
  1. Install Docker Desktop, or point `supabase/config.toml` / `.env` at a hosted Supabase project instead.
  2. `npx supabase login`, `npx supabase link` (hosted) or `npx supabase start` (local), then `npx supabase db push` and `npx supabase functions deploy`.
  3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
  4. Sign up a parent through the app, add a child, then uncomment and adapt the demo rows in `supabase/seed.sql` if you want fixed demo data instead.
- No browser-automation tool was available in this session, so the Login → ProfilePicker → Practice flow has **not been click-tested in a real browser** against a live backend — only unit/RTL-tested and build-checked. Please smoke-test this manually once a Supabase project is wired up.
- RLS policy tests (the spec's "user A cannot read/write user B's students" requirement) are not written yet — needs a real Postgres instance to run against (`supabase test db` or similar), so it's blocked on the same Docker/hosted-project step above.
- Session scoring (`sessions.score`) and `finish-session` are not implemented yet — practice currently runs one question at a time with no session summary screen.

## Phase 2: all four operations — done

**Built**

- `src/features/practice/layouts/subtraction.js` + `generators/subtraction.js` — column subtraction, `a >= b` always enforced so results are never negative, borrow chain correctly handles borrowing across a zero digit (e.g. 103 − 7). Unit tested.
- `src/features/practice/layouts/multiplication.js` + `generators/multiplication.js` — multi-digit × single-digit (1–9) column multiplication, reusing the same digit→carry→digit chain math as addition. Unit tested.
- `src/features/practice/layouts/division.js` + `generators/division.js` — short division with a single-digit divisor (2–9), processed most-significant-digit first (quotient digit → remainder carried forward → next quotient digit → … → final remainder), including leading-zero quotient digits. Unit tested.
- `ColumnQuestion` generalized with `operator` and `stepBoxKind` ('carry' | 'borrow') props so it now serves addition, subtraction and multiplication without duplicating the grid-rendering code.
- New `ShortDivisionQuestion` component (bracket notation: quotient boxes on top, divisor + dividend with remainder boxes below) — division's shape is genuinely different from the other three, so it has its own component but shares `AnswerBox`/`CarryBox`/`NumberPad`/`useColumnEntry`/`nextCursor` with them.
- `src/features/practice/workedSolution.js` — pure, deterministic step-by-step explanations for all four operations (e.g. "units: 7 + 8 = 15. Write 5, carry 1.", "borrow 1 from the next column…", "bring down 4 to make 14…"). Shown under a wrong answer on the Practice page. Unit tested.
- `src/features/practice/operations.js` — a small registry (`generate`, `buildLayout`, `Component`, `componentProps`, `explain`, `displayPrompt`) so `Practice.jsx` doesn't need an if/else per operation; adding a future operation is one registry entry. `Practice.jsx` now picks a random operation per question (simple interleaving — the full weighted mix from section 7 is still Phase 3) and looks up each operation's skill by `generator_key`.
- `supabase/seed.sql` updated with one skill row per operation (`addition`, `subtraction`, `multiplication`, `division`).

**Tests & lint**

- `npm run test` — 61/61 passing (12 more test files than Phase 1: layout + generator tests per operation, a `ColumnQuestion` subtraction smoke test, a `ShortDivisionQuestion` RTL test, worked-solution tests, and an `operations` registry integration test that checks every operation's layout/correctAnswers/component props agree).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.
- One real bug was caught and fixed during this phase: the division layout's final-remainder box (column `-1`) collided with the units column's "remainder carried in" lookup (`col - 1` when `col = 0`), rendering the same box twice and breaking focus. Fixed by only looking up a mid-step remainder box when `col - 1 >= 0`.

**Known issues / scope cuts (same Docker/browser caveats as Phase 1, plus:)**

- **Multiplication is multi-digit × single-digit only.** Multi-digit × multi-digit (partial-product rows + a final sum row, as in section 6) is a materially different, bigger layout — not built yet.
- **Division is short division with a single-digit divisor only.** Full long division (multi-digit divisor, explicit multiply/subtract/bring-down rows) is a different visual shape again — not built yet. Both gaps are earmarked for Phase 5 ("remaining strands" / input types) or a dedicated pass before then if the four core operations need to be fully complete first.
- Worked-solution explanations are shown as plain text under a wrong answer; they're not yet wired into a dedicated "Feedback" screen per section 12 (currently inline on the Practice page).

## Phase 3: adaptive engine — done

**Built**

- `src/lib/adaptive/config.js` — every tuning number in one place (EMA alpha, hint/speed penalties, level-up/ease-down thresholds, unlock threshold, review intervals, the 60/20/10/10 mix, placement-quiz settings and grade→operand-range table).
- `src/lib/adaptive/masteryUpdate.js` — `computeAttemptScore` (0 for any wrong answer; 100 minus a flat speed penalty and a per-hint penalty for a correct one) and `computeMasteryUpdate`, which blends it into a running mastery score via an EMA (so recent attempts weigh more, per section 7), tracks a **signed** streak (positive = consecutive correct, negative = consecutive wrong — so `-3` directly means "3 misses in a row"), and flags `leveledUp` (mastery ≥ 85 with ≥ 10 attempts) and `easedDown` (3 consecutive misses). `computeNextReviewAt` schedules spaced repetition at 1/3/7 days based on the correct streak, due immediately on a miss. Fully unit tested, including the EMA blend across repeated attempts and both threshold edges.
- `src/lib/adaptive/errorPatterns.js` — `classifyStepErrors` turns the server-computed wrong-box list from `submit-attempt` into named error keys per operation (`forgot_carry`, `wrong_borrow`, `multiplication_table_error`, `remainder_tracking_error`, etc.), and `countErrorKeys` collapses them for the `error_patterns` table. Unit tested per operation.
- `src/lib/adaptive/skillTree.js` — `isUnlocked`/`getUnlockedSkills` (a skill unlocks once every prerequisite's mastery clears the configured threshold), `pickFocusSkill` (the easiest unlocked skill not yet levelled up, falling back to the most advanced one once everything is), and `selectNextSkill`, which approximates the section-7 mix (60% focus skill, 20% weak-or-due, 10% easier, 10% harder) with weight renormalized over whichever pools are non-empty. Takes an injectable `rng` for deterministic tests. Unit tested including a 2-skill-deep prerequisite chain and the exact pool/weight arithmetic for a couple of rolls.
- `src/features/placement/placementEngine.js` — the placement quiz (section 8): `recordPlacementAnswer` steps the grade estimate up on a quick-correct answer, down on a wrong one, clamped to grades 1-6, done after 15 questions; `operationForStep` cycles through the 4 known operations; `summarizeForSeeding` turns the quiz history into initial `skill_mastery` seed rows (average attempt score per operation, correct count, trailing streak). Unit tested.
- **Wiring**: `supabase/functions/submit-attempt/index.js` now reads the student's current `skill_mastery` row, calls `computeMasteryUpdate` and `classifyStepErrors`/`countErrorKeys` (imported directly from `src/lib/adaptive/*` — pure JS, no Node/browser APIs, so Deno can bundle it at deploy time), and passes the *computed* values into a rewritten `record_attempt` Postgres function (`supabase/migrations/20261219010000_phase3_adaptive.sql`), which now just persists attempt + mastery + error-pattern counts atomically instead of computing a naive percentage itself.
- `Practice.jsx` now calls `selectNextSkill` (fetching live `skill_mastery` and `skill_prerequisites` rows first) instead of picking an operation uniformly at random, and keeps a per-session, per-skill set of already-asked question signatures to avoid repeating the exact same question.
- New `Placement.jsx` page: runs the 15-question quiz, flashes brief right/wrong feedback, then seeds `skill_mastery`, updates the student's `grade`, and logs a `placement` session. `Home.jsx` now checks whether the student has any `skill_mastery` rows and redirects to `/placement` automatically on first login, per section 8.
- `supabase/seed.sql` now seeds `skill_prerequisites` (subtraction ← addition, multiplication ← addition, division ← multiplication) so the unlock logic has real data to gate on.

**Tests & lint**

- `npm run test` — 106/106 passing (45 more than Phase 2: `masteryUpdate`, `errorPatterns`, `skillTree` and `placementEngine` unit tests).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.

**Interpretation calls worth flagging**

- "Mastery above 85 across the last 10 attempts" (section 7) is implemented as "the EMA mastery score is ≥ 85 and the skill has ≥ 10 total attempts" rather than literally querying the last 10 `attempts` rows — the EMA already weights recent attempts heavily, and this avoids an extra DB round-trip per grading call. If a stricter reading is wanted later, the last-10-rows check is a small addition on top of the existing `attempts` table.
- `skill_mastery.streak` is now **signed** (negative = consecutive misses) so ease-down can be detected from one column. This is a semantic change from Phase 1's always-non-negative streak; nothing else reads that column yet, so no migration of existing data is needed beyond the schema already allowing negative ints.
- The next-question Edge Function from section 11 was not built as a separate function — skill selection stays client-side in `Practice.jsx` (same pattern as session/question creation since Phase 1), since it's not an anti-cheat concern (only answer-grading needs to be server-trusted, and that's already server-side in `submit-attempt`).

**Known issues (same Docker/browser caveats as Phase 1 and 2, plus:)**

- **None of this has run against a real database or Deno runtime.** The rewritten `record_attempt` SQL (a `FOR key, value IN SELECT ... FROM jsonb_each_text(...)` loop) and the Edge Function's relative import of `../../../src/lib/adaptive/*` are both standard, well-documented patterns, but neither has been executed — verify both once a Supabase project is wired up.
- The placement quiz doesn't yet write `questions`/`attempts` rows for its own questions (only the final seed + a `sessions` row) — simpler, but means placement answers aren't visible in the attempt history the way real practice answers are.
- `selectNextSkill`'s "weak" skills are, by construction, almost always claimed by `pickFocusSkill` first (a skill that's both unlocked and below the level-up threshold becomes the *focus*, not a member of "others"); the weak-or-due pool in practice ends up populated mostly by spaced-repetition due-ness, or by a second simultaneously-weak skill once one has already claimed focus. This matches the spec's intent reasonably well but is worth knowing if the mix doesn't look how you expect with only a couple of skills unlocked.

## Phase 4: AI reports — done

**Built**

- `src/lib/aiReport/config.js` — the model name (`claude-haiku-5-5`) and every other tuning number (API call rate limit per student per day, weekly-report minimum gap, strength/weakness mastery thresholds) in one place.
- `src/lib/aiReport/schema.js` — `AiReportSchema` (Zod): `strengths`, `weaknesses`, `recommended_focus`, `child_message`, `parent_report`, matching section 9 exactly. `parseAiReportResponse` pulls the JSON object out of Claude's raw text (robust to a stray code fence or a line of prose around it) and validates it; a parse failure or a schema failure both report as `{ success: false, error }`, treated identically to an API failure by the caller.
- `src/lib/aiReport/buildPayload.js` — builds the **anonymized** payload sent to the AI: the student's UUID as `anonymous_id`, grade, per-skill mastery/attempts/avg-time, and error-pattern counts. Actively refuses (throws) if a name/email/birth-year/PIN field is ever passed in, so a future caller can't accidentally leak PII into the prompt — unit tested.
- `src/lib/aiReport/buildPrompt.js` — the system prompt (tells Claude to judge/explain, never compute maths, and to return JSON-only in the exact five-field shape) and the user prompt (grade + skills + error patterns as JSON). Unit tested for required content and for staying PII-free.
- `src/lib/aiReport/fallbackReport.js` — `buildFallbackReport`: a fully deterministic, rule-based report with the *same shape* the AI's JSON must have (strengths = mastery ≥ 85 skills, weaknesses = mastery < 70 skills named with their most common error pattern, recommended focus = the lowest-mastery skills, templated child/parent messages). Every test asserts its output validates against `AiReportSchema` — the fallback can never itself be the reason a report is missing.
- `supabase/functions/_shared/generateReport.js` — Deno-side orchestration: reads the student's `skill_mastery`/`error_patterns` (joined to skill/strand names), builds the payload, checks the daily rate limit, calls Claude if allowed, validates the response, and falls back to the rule-based report on a rate limit, a network/API failure, or an invalid response — always writing *some* report to `ai_reports` (with a `source` field recording `ai` or `fallback (<reason>)` for debugging). Imports the pure modules above directly from `src/lib/aiReport/*` (no Node/browser-only APIs in them, so Deno can bundle them at deploy time, the same pattern Phase 3 used for the adaptive engine).
- `supabase/functions/generate-report/index.js` — on-demand HTTP entry point (ownership-checked via `owns_student`).
- `supabase/functions/finish-session/index.js` — closes a session (`ended_at`, `score` from that session's attempts), computes accuracy and the list of skills practiced, and kicks off `generateAndStoreReport` via `EdgeRuntime.waitUntil` *without awaiting it* — the response (and therefore the Summary screen) never waits on the AI call, per section 9.
- `supabase/functions/weekly-reports/index.js` — fans out a weekly report to every student, skipping anyone who already has one from within the configured gap. Guarded by a shared `x-cron-secret` header (checked against the `CRON_SECRET` env var) instead of a user JWT, since it isn't scoped to one parent's students.
- `supabase/migrations/20261219020000_phase4_weekly_cron.sql` — documents, step by step, how to enable `pg_cron`/`pg_net` and schedule the weekly call via Supabase Vault (no secret or project URL is hardcoded in the migration, per "never put secrets in code" — the `cron.schedule` call itself is left commented out for the user to run once their own Vault secrets exist).
- Frontend: `Practice.jsx` now has a "Finish session" button (next to "Next question") that calls `finish-session` and navigates to the new `Summary.jsx` page, which shows stars/accuracy/skills-practiced immediately and polls `ai_reports` every 2.5s (up to ~30s) for the session's `child_message`, showing a "your coach is thinking…" placeholder until then — matching section 12's Summary screen and section 9's "never waits for the AI" requirement.

**Tests & lint**

- `npm run test` — 127/127 passing (21 more than Phase 3: `schema`, `buildPayload`, `buildPrompt` and `fallbackReport` unit tests).
- `npm run lint` — clean (added `EdgeRuntime` to the Edge Function globals in `eslint.config.js`).
- `npm run build` — production build succeeds.

**Known issues (same Docker/browser caveats as Phases 1-3, plus:)**

- **The actual AI API call is unverified.** There is no network access in this environment, so `tryCallAi` in `generateReport.js` has never actually run against a real endpoint. The request shape follows the provider's documented API, but double-check the response parsing against a real response once the API key is set (see the provider-swap note below).
- The weekly `pg_cron` schedule is documented but not created — it needs `pg_cron`/`pg_net` enabled and two Vault secrets set up manually (see the migration's comments), none of which can be done without a real hosted Supabase project.
- The placement quiz (Phase 3) still doesn't call `finish-session`, so no AI report is generated from a placement session — only regular practice sessions get one. This seems like the right behavior (the placement quiz is about *finding* a level, not reporting on it) but is worth confirming.
- `Summary.jsx` only surfaces `child_message` to the student. `parent_report` is stored in `ai_reports` but has nowhere to be displayed yet — that's the Parent/Teacher Dashboard, which is Phase 6.

**Provider swap (user-directed, after Phase 4 was built): Anthropic Claude → Groq**

The brief (section 2) names the Anthropic Claude API. The user explicitly asked to use Groq instead (an account/key they already have), so `src/lib/aiReport/config.js` (model `llama-3.3-70b-versatile`, `apiUrl` pointing at Groq's OpenAI-compatible chat completions endpoint) and `generateReport.js`'s `tryCallAi` (renamed from `tryCallClaude`; request body is now `{ model, max_tokens, messages: [system, user] }` with an `Authorization: Bearer` header instead of Anthropic's `x-api-key`/`anthropic-version` headers; response text is read from `body.choices?.[0]?.message?.content` instead of `body.content?.[0]?.text`) were updated to match. The env var the Edge Functions read is now `GROQ_API_KEY`, documented in `README.md`. Everything else — the Zod schema, prompts, rate limiting, and the fallback report — is provider-agnostic and unchanged.

Note on the key itself: the user pasted a real Groq API key into chat. It was never written to any file or commit — only `Deno.env.get('GROQ_API_KEY')` appears in code — and the user was told to treat the pasted key as compromised and rotate it at console.groq.com, then set the new value directly via `supabase secrets set GROQ_API_KEY=...`.

## Phase 5: remaining strands (partial) — done

The full Phase 5 scope (fractions, decimals, money, time, measurement, geometry, data, percentages, order of operations, word problems, plus fraction/number-line/clock/multiple-choice/drag-to-order/coordinate/chart-reading input types) is large enough that attempting all of it at once risked a shallow, untested pass across the board. This phase instead builds two new input types end-to-end (generator → component → grading → registry → seed data → tests) and uses them for one skill each in three strands, with the rest of the strand list deliberately deferred (see below) rather than stubbed out.

**Built**

- `src/lib/answerMatching.js` — `valuesMatch(given, expected)`, a shared string-or-numeric equality check used by every per-box grading path (column boxes, a typed number, a fraction's numerator/denominator), both client-side and in `submit-attempt`. Needed because exact string equality (the original column-box check) breaks for a decimal answer typed with different formatting, e.g. `"7.250"` vs `"7.25"`. `useColumnEntry.grade()` and `submit-attempt/index.js`'s step-error loop were both switched to use it — single digits still compare exactly as before (numeric comparison of `"5"` vs `"5"` is a no-op), so this is a strict generalization, not a behavior change for the existing four operations. Unit tested.
- `src/lib/mathUtils.js` — `gcd` and `randomInt`, small pure helpers shared by the new generators. Unit tested.
- **Registry generalized beyond column layouts.** `operations.js` entries gained a `correctAnswer(q)` field (the box-id-keyed value used for grading — `columnAnswers` for the four arithmetic operations, `{ value }` or `{ numerator, denominator }` for the new ones) and an `inputType` field (`'column' | 'number' | 'fraction'`, stored as `questions.input_type`). `Practice.jsx` now calls `operation.correctAnswer(generated)` and uses `operation.inputType` instead of the Phase 1-4 hardcoded `generated.columnAnswers` / `'column'` — this is what actually makes "add a new input type" a registry-only change, per the brief's goal in section 0. `buildLayout` stays in the registry for column operations; the new operations' `buildLayout` is `() => null` and their `componentProps` simply don't use the (unused) `layout` argument.
- `NumberQuestion.jsx` — one free-typed numeric answer field (optional `$`-style prefix/suffix), for strands where a single value is the answer rather than a column calculation. Grades with `valuesMatch` and reports through the same `{ values, statuses, allCorrect }` shape `ColumnQuestion` already used, so `Practice.jsx`'s `handleSubmit` needed no changes. RTL tested.
- `FractionQuestion.jsx` — a numerator-over-denominator pair of fields. Both parts must match the expected fraction exactly; an equivalent-but-differently-written fraction (e.g. `2/4` for an expected `1/2`) is marked wrong — see "deferred" below. RTL tested.
- **Fractions strand** (`generators/fraction.js`): `fraction_simplify` (a reducible fraction → its lowest-terms form) and `fraction_add_like_denominators` (two fractions sharing a denominator → their unsimplified sum). Both unit tested, including that the simplified answer is actually in lowest terms and numerically equal to the question.
- **Money strand** (`generators/money.js`): `money_adding_prices` (two prices, computed in cents internally to avoid float rounding, answer as a dollars-and-cents string). Unit tested.
- **Percentages strand** (`generators/percent.js`): `percent_of_number` (percent chosen from a small common set and the base number chosen so the answer is always a whole number — no rounding judgement call needed for this skill). Unit tested.
- `supabase/seed.sql` — three new strands (`Fractions` id 6, `Percentages` id 8, `Money` id 9, matching the brief's section-4 numbering) and the four new skill rows, plus prerequisites chaining them onto the existing four (fractions ← division, fraction-add ← fraction-simplify, money ← addition, percent ← division).
- **Placement quiz scoped to stay correct.** `operationForStep` in `placementEngine.js` now filters to `inputType === 'column'` operations only, instead of cycling through every registry entry — the quiz scales difficulty via `gradeToOperandRange`, which only the column generators support; a non-column operation like `percent_of_number` has no grade-scaled difficulty yet, and passing it through unfiltered would have silently asked a fixed-difficulty question and then crashed `NumberQuestion`/`FractionQuestion` on an `undefined` `correctAnswer` (since `Placement.jsx` was reading `generated.columnAnswers` directly). Fixed by filtering the operation list *and* switching `Placement.jsx` to the same `operation.correctAnswer(generated)` call `Practice.jsx` now uses, so this stays correct automatically as more non-column skills are added later.

**Tests & lint**

- `npm run test` — 155/155 passing (28 more than Phase 4: `answerMatching`, `mathUtils`, the three new generator files, `NumberQuestion`, `FractionQuestion`, an expanded `operations` registry test split into column vs. simple-input cases, and an added `operationForStep` test asserting it never selects a non-column operation).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.

**Deliberately deferred (not started this phase)**

- Strands: decimals, time, measurement, geometry, data, order of operations, word problems — none of these have a generator, skill row, or input type yet.
- Fraction sub-skills: parts-of-a-whole, equivalent fractions, comparing, mixed numbers, fraction-of-a-quantity, and unlike-denominator addition — only simplify and like-denominator addition were built.
- Money sub-skills: counting coins/notes, making change — only adding two prices was built.
- Percentages: only "percent of a whole number" (chosen to always divide evenly) — no decimal/rounding handling, no fraction/decimal/percent conversion skill yet.
- Input types: number line, clock, multiple choice, drag-to-order, coordinate, chart reading — not built. `number` and `fraction` were.
- **Equivalent-fraction acceptance.** `FractionQuestion` requires an exact numerator/denominator match; a skill like "write an equivalent fraction" (open-ended, many correct answers) would need `submit-attempt`'s per-box grading to do a cross-multiplication equivalence check instead of `valuesMatch`'s exact/numeric comparison — deliberately not built to avoid a second grading path for one skill that isn't built yet either.
- `classifyStepErrors` (error-pattern tracking) has no mapping for the new generator keys, so wrong answers on the new skills are graded correctly but don't yet contribute to `error_patterns` — they degrade to "no classified error" rather than crashing (the function already returns `[]` for an unknown operation key), but this means the AI/fallback report's error-pattern-based weakness callouts won't be as specific for these skills yet.

## Phase 6: dashboards and polish — done

**Built**

- **Achievements and streaks** (section 10's `achievements` table, "optional, phase 6"): `src/lib/streak.js` (`computeDailyStreak` — consecutive calendar days with a session, counting back from today) and `src/lib/achievements.js` (`BADGES` registry + `checkNewAchievements`, pure: first session, a perfect session of 5+ questions, 3/7/30-day streak milestones, 1/5/10 skills-mastered milestones — using `>=` against already-earned keys rather than `===` so a session that jumps past a milestone in one go, e.g. mastering 3 skills at once, still awards all of them). Both fully unit tested. `supabase/migrations/20261219030000_phase6_achievements.sql` adds the `achievements` table with the same `owns_student`-based RLS policy as every other student-data table. `finish-session/index.js` now computes the student's current streak and mastered-skill count, checks for newly-earned badges, records them, and returns the keys; `Summary.jsx` shows each one earned this session, and `Home.jsx` now shows the current daily streak ("🔥 N days in a row!"), covering the "today's goal, streak" part of section 12's Home screen (no strand picker yet — see below).
- **Parent/Teacher dashboard** (section 12): new `src/pages/Dashboard.jsx` (route `/dashboard`, linked from `ProfilePicker.jsx`), reusing the existing RLS-protected queries rather than a new Edge Function (everything it reads is already scoped to the signed-in parent/teacher by the `*_owned` policies). Per student: time spent and session count from a new `student_stats` view (same migration file — a plain view with `security_invoker = true` so it inherits the querying user's own row visibility instead of the view owner's, consistent with every other RLS-scoped table), a mastery heatmap by strand (`src/lib/dashboardStats.js`'s `buildStrandAverages`, unit tested, colored red-to-green via `src/lib/masteryColor.js`, also unit tested), earned badges, the latest AI report's `parent_report` text (finally surfaced — Phase 4 left it with nowhere to go), and a per-student settings form (difficulty ceiling, session length, sound on/off) persisted into `students.settings` jsonb. The page heading reads "Your class" for a teacher profile and "Your children" for a parent, so one dashboard serves both roles per section 3's "teachers also see a class overview" rather than a separate screen — a teacher and a parent only differ in how many students their account owns, not in what the dashboard shows them. `Login.jsx`'s signup form gained a parent/teacher role picker (it previously hardcoded every new signup to `'parent'`, which would have made the teacher half of this unreachable from the UI).
- **Accessibility pass** (section 13): `motion-reduce:animate-none` added to the one animation in the codebase (the active-box pulse in `AnswerBox.jsx`), which follows the OS `prefers-reduced-motion` setting for free via Tailwind's variant — no app-level toggle needed for that one. High contrast and a dyslexia-friendly font *are* app-level preferences (no OS equivalent to read), so `src/lib/a11yPrefs.js` (localStorage-backed get/set/apply, unit tested) plus a small always-reachable `AccessibilityMenu` component (gear icon, on `Home.jsx` and `ProfilePicker.jsx`) toggle `.high-contrast`/`.dyslexia-font` classes on `<html>`, styled in `src/index.css`.
- **Offline tolerance** (section 13: "queue attempts in IndexedDB and sync when the connection returns, using client-generated attempt IDs for idempotency"): `src/lib/offlineQueue.js` (`enqueueAttempt`, `removeFromQueue`, `flushOfflineQueue`, unit tested including the idempotent-dedupe-by-attemptId case and "stop at the first failure, keep order" behavior). `Practice.jsx`'s `handleSubmit` now queues the attempt locally instead of losing it when `navigator.onLine` is false or the `submit-attempt` call itself fails, shows "saved offline" feedback instead of claiming server confirmation it doesn't have, and syncs the queue on mount and on the browser's `online` event; "Finish session" is disabled while anything is still queued, so a session is never closed with unsynced answers silently missing.
- **README deployment guide** (section 14): a new "Deployment" section covering the Supabase backend (`supabase db push`, `functions deploy`, secrets, seeding, the weekly-cron migration) and the static frontend (build command, output dir, env vars, and the SPA-fallback config each of Vercel/Netlify/Cloudflare Pages needs for client-side routing).

**Tests & lint**

- `npm run test` — 185/185 passing (12 more than Phase 5: `streak`, `achievements`, `masteryColor`, `dashboardStats`, `a11yPrefs`, `offlineQueue`).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.

**Deviations and scope cuts**

- **Offline queue uses localStorage, not IndexedDB.** The brief names IndexedDB specifically; localStorage was used instead because it's synchronous, needs no setup or polyfill to unit test, and a bounded queue of small pending-attempt JSON objects fits comfortably within its size limits. `offlineQueue.js` takes its storage as a parameter, so swapping in an IndexedDB-backed adapter later is a localized change, not a rewrite.
- **No separate kid-facing "Student progress" screen** (section 12's "mastery map of the skill tree ... trend charts, strengths and weaknesses"). The mastery heatmap was built for the *parent* dashboard instead; a student-facing version with trend charts over time is not built.
- **No strand picker on Home** ("let MathPal choose, or the child can choose a topic" — section 12). `Practice.jsx`'s adaptive engine already picks the skill automatically; giving the student a choice of strand first is deferred.
- **No class-vs-individual distinction beyond ownership.** "Class overview" for a teacher is the same `Dashboard.jsx` a parent sees, just with different heading copy — there's no separate roster/grouping concept, since a teacher's students are already just every row where `parent_id = auth.uid()`, exactly like a parent's children.
- Same Docker/no-live-Supabase/no-browser caveats as every prior phase: the new migration, the `student_stats` view's `security_invoker` RLS behavior, and the achievements-insert path in `finish-session` have not been run against a real database.

**Addendum: dashboard settings wired into Practice.jsx**

The three settings above are no longer just stored — `src/lib/studentSettings.js` (`DEFAULT_STUDENT_SETTINGS`, `withSettingsDefaults`, unit tested) centralizes what "unset" means so `Dashboard.jsx` (which writes `students.settings`) and `Practice.jsx` (which now reads it) can't drift apart.

- **`difficultyCeiling`**: `Practice.jsx` fetches the student's settings once per session and, for every question, computes `Math.min(student.grade, difficultyCeiling)` and feeds the placement quiz's existing `gradeToOperandRange` (`src/features/placement/placementEngine.js`, already unit tested) as the `range` passed to `operation.generate(range)`. This caps operand size independently of how far the skill tree has unlocked — a precocious kid can unlock advanced skills while a parent still keeps the numbers small. Only the column operations' generators honor `range`; the Phase 5 `number`/`fraction` operations ignore the extra argument (already-documented scope limit, unchanged by this).
- **`sessionLength`**: Practice now shows "Question N of `sessionLength` (today's goal)" and a congratulatory banner once reached — a *goal*, not a hard cap, so the session doesn't auto-end or block further questions (positive reinforcement, section 13; a parent sets a target, not a ceiling the child feels stopped by).
- **`soundOn`**: `src/lib/sound.js` adds two short Web-Audio-synthesized chimes (correct answer, level-up) — no bundled audio files. Not unit tested, same as every other real-audio/real-DOM concern in this project; the gating logic (`if (allCorrect && settings.soundOn)`) that decides whether to call it lives in `Practice.jsx` and *is* covered by the surrounding tests passing.

`npm run test` — 189/189 passing (4 more: `studentSettings`). `npm run lint`/`npm run build` clean.

## Phase 7: student progress screen + strand picker — done

The brief's phases end at 6; this continues down the "Next" list from Phase 6's close, in order of value, skipping RLS tests (still blocked on a real Postgres instance) and the full Phase 5 strand backlog (too large for one pass — tracked separately).

**Built**

- `src/lib/skillMasteryMap.js` — `buildSkillMasteryMap` (groups skills by strand, sorted by strand then skill `sort_order`, each with its mastery score and whether it's been attempted at all) and `summarizeStrengthsWeaknesses` (same `strengthMasteryThreshold`/`weaknessMasteryThreshold` as `AI_REPORT_CONFIG`, so this screen and the AI/fallback report can't disagree about what "mastered" means). Both pure and unit tested, including the case that matters most for tone: a never-attempted skill is "not started," not a weakness — lumping it in with genuinely-struggling skills would read as discouraging for no reason.
- `src/pages/Progress.jsx` (route `/progress`) — the kid-facing "Student progress" screen section 12 asks for: a mastery map colored red-to-green per skill (`masteryToColorClass`, already built for the parent dashboard), grouped by strand, plus "You're great at" / "Keep practicing" lists. This is the per-*skill*, student-facing counterpart to `Dashboard.jsx`'s per-*strand*-averaged, parent-facing heatmap — deliberately not the same component, since a parent wants an at-a-glance strand summary and a student wants to see their own skill tree.
- **Strand picker on Home** (section 12: "a strand picker — the child can choose a topic or let MathPal choose"). `Home.jsx` now fetches `strands` and offers a `<select>` (default "Let MathPal choose") before "Start practice"; the choice is passed to `Practice.jsx` via router state (`navigate('/practice', { state: { strandId } })`) rather than a query param, since it's a one-shot session preference, not a bookmarkable URL. `Practice.jsx` reads it with `useLocation()`, filters the skill tree to that strand for `selectNextSkill`, and — if nothing in the chosen strand is unlocked yet — falls back to the full mix with a one-time on-screen notice rather than leaving the student stuck with no question at all. `Home.jsx` also links to the new `/progress` page ("See my progress").

**Tests & lint**

- `npm run test` — 195/195 passing (6 more than the settings-wiring addendum: `skillMasteryMap`).
- `npm run lint` — clean.
- `npm run build` — production build succeeds.

**Known limitations**

- The strand filter only narrows *which skill* `selectNextSkill` picks from; it doesn't change question *difficulty* within that strand (that's still `difficultyCeiling`, unrelated). A strand with only one, already-mastered skill will keep serving that same skill rather than a "nothing left to do" state — acceptable for now since the skill tree itself is still small (Phase 5's strand backlog), but worth revisiting once there are many skills per strand.
- Same Docker/no-live-Supabase/no-browser caveats as every prior phase — this has been verified with `npm run test`/`lint`/`build` only, never a real click-through against a seeded database.

## Phase 8: real IndexedDB-backed offline queue — done

Closes the Phase 6 deviation noted above: `src/lib/offlineQueue.js` now actually uses IndexedDB, as section 13 asks, instead of localStorage.

**Built**

- `offlineQueue.js` was restructured around a `QueueAdapter` interface (`{ getAll, put, delete }`, all async) rather than a synchronous `storage` object. `loadQueue`, `enqueueAttempt`, `removeFromQueue` and `flushOfflineQueue` are now adapter-agnostic and contain all the logic that actually matters — idempotent-by-attemptId enqueue, and an ordered flush that stops at the first failure — and that logic is still fully unit tested, now against a tiny in-memory fake adapter instead of a fake localStorage.
- `createIndexedDbAdapter()` is the real browser-side adapter: one object store keyed by `attemptId` (so a duplicate `put` naturally upserts, matching the old dedupe behavior), with an internal `_sequence` counter stamped onto each record so `getAll()` can return attempts in the order they were queued (IndexedDB's `getAll()` doesn't otherwise guarantee that). It is **not unit tested** — same as `src/lib/sound.js`'s Web Audio calls — there's no browser available in this environment to verify a real IndexedDB transaction against; what's tested is the adapter-agnostic logic above, which is where a bug would actually hide. If `indexedDB` isn't available at all (non-browser environment), a no-op adapter is used instead of throwing — offline tolerance degrades gracefully rather than crashing the app.
- `Practice.jsx` updated for the now-fully-async API: `pendingSyncCount` no longer has a synchronous `loadQueue().length` initializer (impossible with IndexedDB) — it starts at 0 and is populated moments later by the mount-time `syncOfflineQueue()` call that was already there; both `enqueueAttempt(...)` call sites in `handleSubmit` are now awaited.

**Tests & lint**

- `npm run test` — 195/195 passing (same count as Phase 7 — `offlineQueue.test.js` was rewritten in place against the new adapter shape, not added to).
- `npm run lint` / `npm run build` — clean.

**Known limitation**

- Still unverified against a real browser (same caveat as everything else in this project) — in particular, `createIndexedDbAdapter`'s transaction handling has never actually run. The design follows the standard IndexedDB request/transaction pattern closely, but a first real run is worth a careful look, especially the `onupgradeneeded` object-store creation path.

## Phase 9: Decimals, Time, Measurement and Word problems strands — done

Picks up part of the Phase 5 strand backlog (section 4 strands #7, #10, #11, #15) and, with it, the first new answer input type since Phase 5: `multiple_choice`.

**Built**

- `src/features/practice/MultipleChoiceQuestion.jsx` — a new input-type component: one button per option, graded immediately on click (no separate "check" step, since that's the point of multiple choice). Uses the existing `valuesMatch` helper and the same keyed-box `onSubmit({ values, statuses, allCorrect })` contract as every other input type, with a single key (`choice`), so neither `Practice.jsx` nor `submit-attempt`'s grading loop needed any changes to support it.
- Four new generators, each pure and unit tested:
  - `generators/decimal.js` — `generateDecimalAddQuestion` (adds two one-decimal-place numbers via integer-tenths arithmetic, so there's no floating-point rounding risk) and `generateDecimalCompareQuestion` (`<`/`=`/`>` via `multiple_choice`).
  - `generators/wordProblem.js` — `generateWordProblemAdditionQuestion`: picks a random name/item/two numbers and one of two sentence templates, per section 4 #15's explicit requirement that templates vary names/items/numbers while "the correct answer is always computed by code," never read off the template text.
  - `generators/measurement.js` — `generateUnitConversionQuestion`: unit conversion restricted to multiplying by a power of ten (m→cm, cm→mm, km→m, kg→g, l→ml); division-based conversions (e.g. cm→m) are deferred, since they'd need fraction/decimal answers rather than a plain integer.
  - `generators/time.js` — `generateElapsedTimeQuestion`: elapsed time in minutes between two same-day clock times. Deliberately does **not** handle day-wrap (an end time past midnight) or calendar dates — `durationMinutes` is capped so `startMinutes + durationMinutes` always stays under 24:00.
- 5 new skills wired into `operations.js`: `decimal_add`, `decimal_compare` (the new `multiple_choice` type), `word_problem_addition`, `measurement_convert_length`, `time_elapsed_minutes`.
- `supabase/seed.sql`: new strand rows for Decimals (7), Time (10), Measurement (11) and Word problems (15) — numbered to match section 4 of the brief, not just appended — plus the 5 new skill rows and prerequisite edges (`decimal_add <- addition`, `decimal_compare <- decimal_add`, `word_problem_addition <- addition`, `measurement_convert_length <- multiplication`, `time_elapsed_minutes <- subtraction`), following the existing precedent of gating a new skill on the whole-number operation it most depends on.

**Tests & lint**

- `npm run test` — 215/215 passing (20 more than Phase 8: 4 generator test files + the new component's RTL test).
- `npm run lint` / `npm run build` — clean.

**Known limitations / still-deferred backlog**

- Decimals: only one decimal place (tenths), add and compare only — place value, subtract, multiply/divide by 10/100/1000, rounding, and fraction-to-decimal conversion are all still deferred.
- Word problems: one template family (one-step addition) with two sentence shapes. Subtraction/multiplication/division word problems and two-step problems are deferred.
- Measurement: length/mass/capacity conversion by multiplication only (whole, larger-to-smaller unit). Division-based conversions, perimeter, area and volume are deferred.
- Time: elapsed minutes between two same-day clock times only. Reading an analog/digital clock face, day-wrap, and calendar problems are deferred.
- Geometry (strand #12), Data (#13), and Order of operations/algebra (#14) remain entirely unbuilt.
- Same Docker/no-live-Supabase/no-browser caveats as every prior phase.

## Next

In rough order of value: the remaining Phase 5 backlog strands (Geometry, Data, Order of operations/algebra — none built yet) and the still-deferred sub-skills within Decimals/Word problems/Measurement/Time listed above, and RLS tests ("user A cannot read or write user B's students") once a real Postgres instance is available to run them against.
