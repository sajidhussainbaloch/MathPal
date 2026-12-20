# MathPal: Project Brief for Claude (VS Code / Claude Code)

> **Note (December 2026):** This is the original product brief written for a Supabase backend. The app has since been migrated to **Cloudflare Workers + D1 + Wrangler**, and Supabase has been removed from the codebase. See `README.md` for the current stack, setup and deployment guide.

> Put this file in the project root. Tell Claude: **"Read MATHPAL_PROMPT.md and follow it. Start with Phase 1."**
> You can also rename it to `CLAUDE.md` so Claude Code loads it automatically in every session.

---

## 0. How Claude must work in this project

- Read this whole file before writing code.
- Work **one phase at a time** (section 14). Before each phase, give a short plan (files to create, what will be tested). Then build it.
- After each phase: run the tests and the linter, fix failures, update `PROGRESS.md` (what is done, what is next, known issues), and make a git commit with a clear message.
- Ask me before making big decisions that are not covered here (changing the stack, adding paid services).
- Never put secrets in code. Never commit `.env` files. Keep a `.env.example`.
- Keep code simple and readable. Prefer small files and small functions. Add short comments only where the logic is not obvious.
- Language: plain **JavaScript** (ES modules). **No TypeScript.** Use JSDoc comments for type hints on important functions.

---

## 1. Product summary

**MathPal** is a web app that trains primary school students (about ages 5-12, Grades 1-6) in **all primary mathematics**, not only addition.

The app gives one question at a time. The student answers. The app records the result, updates a skill profile, and chooses the next question to match the student's level. An AI judges the student's **strengths and weaknesses**, writes encouraging feedback for the child, and writes progress reports for the parent or teacher.

A database stores all progress.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18+ (`.jsx`, function components, hooks), Vite, Tailwind CSS, React Router |
| Server state | TanStack Query |
| Animations | Framer Motion (respect `prefers-reduced-motion`) |
| Charts | Recharts |
| Backend | **Supabase** (Postgres, Auth, Row Level Security, Edge Functions, Cron) |
| Edge Functions | Supabase Edge Functions (Deno runtime), written in **JavaScript** (`index.js`) |
| AI | Anthropic Claude API, called **only** from Edge Functions. Key stored with `supabase secrets set ANTHROPIC_API_KEY=...` |
| Validation | Zod (frontend and Edge Functions) |
| Tests | Vitest + React Testing Library; SQL/RLS checks with Supabase local (`supabase start`) |
| Tooling | ESLint, Prettier, Supabase CLI |

Notes:
- Use the Supabase CLI for everything database-related: `supabase init`, `supabase start` (local dev), `supabase migration new`, `supabase db push`, `supabase functions deploy`.
- All schema changes go in `/supabase/migrations/*.sql`. Never change the database by hand without a migration.
- The frontend uses the public anon key only. The service-role key is used **only** inside Edge Functions and never reaches the browser.

---

## 3. Users and authentication

- **Parent/Teacher**: signs up and logs in with Supabase Auth (email + password). Creates and manages student profiles.
- **Student**: no email. The parent's device stays logged in. The student picks their avatar from a profile picker and enters a 4-digit PIN (verified in an Edge Function; PIN stored hashed). Student data is protected by Row Level Security through the parent's account (`parent_id = auth.uid()`).
- A teacher account can have many students (a class). A parent account can have many children. Use one `profiles.role` field (`parent` or `teacher`).
- Every table that holds student data must have **RLS enabled** with policies so a user can only read or write their own students' data. Write tests that prove another user cannot read it.

---

## 4. Curriculum: ALL primary mathematics

Build the curriculum as **data** (seeded in the database and defined in code generators), not hard-coded into screens. Each **skill** has a strand, a grade level, prerequisites, and a question generator. Cover at least these strands:

1. **Numbers and place value**: counting, reading and writing numbers, place value (ones, tens, hundreds, thousands...), comparing and ordering, skip counting, odd/even, number patterns, rounding, Roman numerals (optional).
2. **Addition**: single digit, two digit without carry, with carry, three digit and larger, multiple carries, adding 3+ numbers, missing-number problems.
3. **Subtraction**: no borrow, with borrow, borrow across zero, larger numbers, missing-number problems.
4. **Multiplication**: tables 2-12, multiply by 10/100, 2-digit x 1-digit, 2-digit x 2-digit, larger numbers (partial products).
5. **Division**: sharing and grouping, division facts, short division, long division, remainders.
6. **Fractions**: parts of a whole, equivalent fractions, comparing, simplifying, add/subtract (like and unlike denominators), mixed numbers, fraction of a quantity.
7. **Decimals**: place value, comparing, add/subtract, multiply/divide by 10/100/1000, rounding, converting fractions to decimals.
8. **Percentages (upper grades)**: basic percent of a number, fraction/decimal/percent links.
9. **Money**: counting coins and notes, making change, adding prices.
10. **Time**: reading analog and digital clocks, elapsed time, calendars.
11. **Measurement**: length, mass, capacity, unit conversion, perimeter, area, volume.
12. **Geometry**: 2D and 3D shapes, angles, symmetry, lines, coordinates.
13. **Data**: tally charts, pictographs, bar charts, simple averages (mean).
14. **Order of operations and algebra basics (upper grades)**: BODMAS/PEMDAS, finding the unknown, simple patterns and rules.
15. **Word problems**: every operation, one-step and two-step. Generate from templates in code (names, items and numbers vary), so the correct answer is always computed by code.

Start with strands 1-5 (the four operations) in the first release, then add the rest strand by strand. Design the skill system so adding a new strand needs only: a skill seed, a question generator, and (if needed) a new answer input type. No changes to the engine.

Make grade bands configurable (Grade 1 to Grade 6). A student has a starting grade, chosen by the parent, which a short placement quiz can adjust (see section 8).

---

## 5. Question and answer types

The engine must support several **answer input types**, so one app covers every strand:

| Input type | Used for |
|---|---|
| `column` | Vertical arithmetic: addition, subtraction, multiplication (partial products), long division, decimals aligned by the decimal point |
| `number` | A single typed number (facts, missing number, measurement) |
| `multiple_choice` | Comparing, shapes, concept questions |
| `fraction` | Numerator/denominator boxes, mixed numbers |
| `order` / `drag` | Ordering numbers, sorting, matching |
| `number_line` | Place or read a value on a number line |
| `clock` | Read a clock face or set the hands |
| `coordinate` | Tap or enter a point on a grid |
| `chart_read` | Read values from a bar chart or pictograph |
| `word_problem` | Text + number answer (with optional working box) |

Each question record stores: skill ID, input type, the displayed question data (JSON), the correct answer, and the expected solving time.

**All questions are generated by code, never by the AI.** Correct answers are always computed in code, tested with unit tests, and checked for sensible ranges (no negative results in early subtraction, whole-number division when required, and so on).

---

## 6. Interactive column entry (the signature feature)

For arithmetic questions the numbers appear in **vertical column format**, like paper maths. The student types digit by digit and the cursor moves automatically, in the same order a child would work on paper.

### Addition example: `47 + 38`

```
        [c]        <- carry box above the tens column
          4  7
        + 3  8
        -------
        [ ][ ]     <- answer boxes (tens, units)
```

Rules:
- When the question appears, the cursor starts in the **units** answer box.
- Each box accepts exactly **one digit**. Letters and extra digits are rejected.
- After the student types the units digit, the cursor jumps to the **carry box** above the tens column. After the carry, the cursor jumps to the **tens answer box**. Then to the next carry box (into hundreds), then the hundreds answer box, and so on.
- Pattern: `digit -> carry -> digit -> carry -> digit`.
- **Backspace** on an empty box moves back to the previous box. The student can also tap any box to edit it. Arrow keys move freely.
- The active box has a clear glow or pulse. An on-screen **number pad** is shown on touch devices, sending the same events as the keyboard.
- **Carry setting** (per student, set by the parent): "Always ask for carry" (enter 0 if none) or "Skip carry box when there is no carry".
- After submitting, each box is marked correct (green) or wrong (amber, not harsh red), so the child sees exactly which step went wrong.

### Other operations use the same engine with different layouts

- **Subtraction**: units -> borrow -> tens -> borrow -> hundreds. Show the borrowed digits crossed out and re-written.
- **Multiplication**: units -> carry -> tens ..., with extra partial-product rows (and a zero placeholder) for multi-digit multipliers, then a final sum row.
- **Long division**: step-by-step layout: quotient digit -> multiply -> subtract -> bring down -> next quotient digit, ending with the remainder.
- **Decimals**: columns aligned on the decimal point (the point is fixed, not typed over).

### Implementation requirements

- Describe each layout as **data**: an ordered array of boxes (`{ id, kind: 'digit' | 'carry' | 'borrow' | 'partial' | ..., column }`). The component only renders the layout and follows it.
- Implement cursor logic as a **pure function** `nextCursor(state, event)` in `/src/lib/nextCursor.js`, separate from React. Unit test it thoroughly for every operation layout.
- A custom hook `useColumnEntry(layout)` holds values, the active box index and each box's status. Components: `<ColumnQuestion />`, `<AnswerBox />`, `<CarryBox />`, `<NumberPad />`.
- Boxes are `<input maxLength={1} inputMode="numeric" />`. Keep an array of refs and focus the next box in an effect keyed to the active index (no `setTimeout` hacks). Use `inputMode="none"` while the on-screen NumberPad is shown.
- Accessibility: every box has an `aria-label` ("Units digit", "Carry into tens"); the active box is announced with `aria-live`.
- Record **step-level errors** for each attempt: e.g. `{ step: 'carry_tens', expected: 1, given: 0 }`. This is the data the AI uses to find specific weaknesses.

---

## 7. Adaptive engine

Runs in an Edge Function (or in shared pure JS modules that the function imports) and is fully unit tested.

- **Skill tree**: each skill has prerequisites. A skill unlocks when its prerequisites reach a mastery threshold.
- **Mastery score** (0-100) per student per skill, updated after every attempt using: correctness, speed against expected time, hints used, and recent trend (recent attempts weigh more).
- **Next-question mix** (roughly):
  - 60% current-level skill
  - 20% weak or due-for-review skills (spaced repetition: revisit after 1, 3 and 7 days)
  - 10% easier confidence builders
  - 10% slightly harder stretch questions
- **Level up** when mastery is above 85 across the last 10 attempts. **Ease down** (or insert review questions) after 3 consecutive misses.
- **Error-pattern tracking**: count error types per skill (forgot carry, wrong borrow, table fact wrong, place-value slip, fraction denominator mistake, ...). Use them to choose targeted practice questions.
- Avoid repeating the same question within a session. Mix strands within a session so practice feels varied (interleaving), while keeping a main focus skill.
- Keep all tuning numbers (thresholds, weights, mix) in one config file so they are easy to adjust.

---

## 8. Placement quiz (first login)

A short adaptive quiz (about 15 questions) across strands starts each new student at the right level. It starts at the parent-chosen grade, steps up when answers are right and quickly, and steps down when wrong. The results seed the initial `skill_mastery` rows.

---

## 9. AI analysis (Claude API, in an Edge Function)

Claude **judges and explains**; code **generates and checks** the maths.

- After each session, and weekly (scheduled), call the Anthropic API from an Edge Function with structured data: mastery per skill, error patterns, response times, recent attempts, grade level.
- Ask Claude to return **JSON** (validated with Zod) with:
  - `strengths` (list)
  - `weaknesses` (list, with the specific pattern, e.g. "forgets the carry when adding tens")
  - `recommended_focus` (skills for the next sessions)
  - `child_message` (1-2 sentences, simple, encouraging, age appropriate)
  - `parent_report` (short, clear, practical home tips)
- Use a Claude model from the current model list in the Anthropic docs. Keep the model name in one config constant.
- Store results in `ai_reports`. If the API fails or the JSON is invalid, fall back to a rule-based summary. The student's summary screen never waits for the AI: generate in the background and show it when ready.
- **Privacy**: send only an anonymous student ID and learning data to the AI. Never send names, emails or other personal data.
- Rate-limit AI calls per student per day.

---

## 10. Database (Supabase Postgres)

Use `uuid` primary keys (`gen_random_uuid()`), `timestamptz` timestamps, and `jsonb` for flexible data. Enable RLS on every table.

Core tables:

- `profiles` (id = auth.users.id, role, display_name, created_at)
- `students` (id, parent_id -> profiles, display_name, avatar, grade, birth_year (optional), pin_hash, settings jsonb, created_at)
- `strands` (id, name, sort_order)
- `skills` (id, strand_id, name, grade_level, input_type, generator_key, expected_time_sec, sort_order)
- `skill_prerequisites` (skill_id, requires_skill_id)
- `sessions` (id, student_id, type [`practice` | `placement` | `review`], started_at, ended_at, score)
- `questions` (id, skill_id, session_id, input_type, prompt_json jsonb, correct_answer jsonb, created_at)
- `attempts` (id, student_id, question_id, session_id, submitted_answer jsonb, is_correct boolean, step_errors jsonb, time_ms int, hints_used int, created_at). Use a client-generated `id` so retries are idempotent.
- `skill_mastery` (student_id, skill_id, mastery_score, attempts_count, correct_count, streak, last_practiced_at, next_review_at), primary key (student_id, skill_id)
- `error_patterns` (student_id, skill_id, error_key, count, last_seen_at)
- `ai_reports` (id, student_id, session_id nullable, type [`session` | `weekly`], report jsonb, created_at)
- `achievements` (student_id, badge_key, earned_at) (optional, phase 6)

Requirements:
- Indexes on `attempts(student_id, created_at)`, `skill_mastery(student_id, next_review_at)`, `sessions(student_id, started_at)`.
- RLS policies: a parent/teacher can access rows only where `students.parent_id = auth.uid()` (use a helper SQL function such as `owns_student(student_id)`). Attempts and mastery are written through Edge Functions (service role) or through policies that check ownership.
- Provide `/supabase/seed.sql` with strands, a starter set of skills (strands 1-5), prerequisites, and one demo parent and student for local development.
- Writing an attempt and updating mastery must happen in **one transaction** (use a Postgres function / RPC).

---

## 11. Edge Functions (JavaScript)

Place them in `/supabase/functions/<name>/index.js`, with shared code in `/supabase/functions/_shared/`.

- `student-login`: verify the PIN, return the student profile.
- `next-question`: choose the next skill via the adaptive engine, generate the question, store it, return it (without the answer, if the check happens on the server).
- `submit-attempt`: check the answer on the server, record the step errors, update mastery and error patterns in one transaction, return the result and an explanation.
- `finish-session`: close the session, compute the score, trigger the AI report in the background.
- `generate-report`: call the Claude API and store the validated report. Also callable from the weekly cron job.
- Schedule with `pg_cron` + `pg_net` (or Supabase scheduled functions): weekly reports and the nightly review-queue update.
- Share the question generators and the answer-check logic in `_shared/` so the frontend can import the same pure functions for instant feedback where it is safe to do so.

---

## 12. Screens

- **Auth**: parent sign up / log in.
- **Profile picker**: avatars and PIN entry.
- **Home**: today's goal, streak, "Start practice", and a strand picker (the child can choose a topic or let MathPal choose).
- **Practice**: the question (any input type), progress bar, hint button, on-screen number pad.
- **Feedback**: immediate and kind. After a wrong answer, show a step-by-step worked solution (e.g. "7 + 8 = 15. Write 5, carry 1.").
- **Session summary**: stars, accuracy, skills practiced, and the AI's encouraging message.
- **Student progress**: a mastery map of the skill tree (colors from red to green), trend charts, strengths and weaknesses.
- **Parent/Teacher dashboard**: all students, time spent, mastery heatmap by strand, the AI reports, and settings (carry mode, difficulty ceiling, session length, sound on/off). Teachers also see a class overview.

---

## 13. UX, accessibility and quality

- Playful but clean: large rounded buttons, big readable digits, a friendly mascot, celebration animations (sound toggle available).
- **Positive reinforcement only**: no harsh red screens or negative sounds. Say "Almost! Let's look at the carry."
- Mobile and tablet first. Large touch targets.
- Accessibility: keyboard navigation, high contrast, `aria` labels, reduced-motion support, readable dyslexia-friendly font option.
- Children's privacy: collect the minimum, hash PINs, no ads, no third-party trackers, no personal data sent to the AI.
- **Offline tolerance**: queue attempts in IndexedDB and sync when the connection returns, using client-generated attempt IDs for idempotency.
- Tests:
  - Unit tests for every question generator (answers correct, values in range, no duplicates).
  - Unit tests for `nextCursor` for every column layout.
  - Unit tests for mastery updates and next-question selection.
  - React Testing Library tests for column entry (typing a digit moves focus to the right box).
  - RLS tests: user A cannot read or write user B's students.
- Add `npm run lint`, `npm run test`, and `npm run dev` scripts. Keep the build green at every commit.

---

## 14. Phases (build in this order)

**Phase 1: Foundation + column addition**
Project setup (Vite + React + Tailwind), Supabase local setup, migrations for the core tables with RLS, parent auth, student profile picker with PIN, the column-entry component for **addition** (with `nextCursor` and tests), attempts saved to the database.

**Phase 2: All four operations**
Subtraction, multiplication and long division layouts reusing the column engine. Question generators for strands 1-5 with unit tests. Worked-solution explanations.

**Phase 3: Adaptive engine**
Skill tree and prerequisites, mastery updates, next-question selection, spaced repetition, error-pattern tracking, placement quiz.

**Phase 4: AI reports**
Edge Function with the Claude API, Zod validation, report storage, session summary with the AI message, weekly scheduled reports, fallback text.

**Phase 5: Remaining strands**
Fractions, decimals, money, time, measurement, geometry, data, percentages, order of operations, word problems. Add the extra input types (fraction, number line, clock, multiple choice, drag-to-order, coordinate, chart reading).

**Phase 6: Dashboards and polish**
Parent/teacher dashboard, class view, progress charts, achievements and streaks, offline sync, accessibility pass, README and deployment guide (frontend to Vercel, Netlify or Cloudflare Pages; backend on Supabase).

---

## 15. Project structure (suggested)

```
/
  MATHPAL_PROMPT.md
  PROGRESS.md
  README.md
  .env.example
  /src
    /components        shared UI (Button, NumberPad, Mascot, StarBar)
    /features
      /practice        ColumnQuestion, AnswerBox, CarryBox, useColumnEntry, input types
      /progress        MasteryMap, TrendChart
      /parent          Dashboard, ReportCard
    /lib               supabase client, nextCursor.js, offline queue, api helpers
    /pages             Login, ProfilePicker, Home, Practice, Summary, Progress, Parent
  /supabase
    /migrations
    /functions
      /_shared         generators, answer checking, adaptive engine, zod schemas
      /student-login
      /next-question
      /submit-attempt
      /finish-session
      /generate-report
    seed.sql
    config.toml
```

---

## 16. Definition of done for each phase

- All tests and lint pass.
- The feature works in the browser (check manually and describe what was checked).
- `PROGRESS.md` is updated.
- No secrets in the repo.
- A git commit is made with a clear message.

**Begin now with Phase 1.** First show the plan and the folder structure. Then build the column-addition component first, so the cursor behavior (units -> carry -> tens -> carry -> hundreds) can be tested before the database work.
