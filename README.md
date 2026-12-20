<div align="center">

<!-- ✨ Animated hero banner -->
<a href="https://mathpal.ssajidhb.workers.dev">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,24&height=240&section=header&text=MathPal&fontSize=78&fontColor=ffffff&animation=fadeIn&fontAlignY=36&desc=Adaptive%20Maths%20Practice%20for%20Grades%201-6&descAlignY=57&descSize=20&descAlign=50" alt="MathPal — Adaptive Maths Practice for Grades 1-6" width="100%" />
</a>

<!-- ⌨️ Animated typing line -->
<a href="https://mathpal.ssajidhb.workers.dev">
  <img src="https://readme-typing-svg.demolab.com?font=Nunito&weight=800&size=24&duration=2600&pause=900&color=6366F1&center=true&vCenter=true&width=780&lines=Practice+that+adapts+to+every+child;Instant+feedback+and+smart+revision;Mastery+maps%2C+badges+and+streaks;Coach+notes+for+parents+and+teachers;100%25+Cloudflare+Workers+%2B+D1" alt="Animated typing tagline" />
</a>

<br />

<a href="https://mathpal.ssajidhb.workers.dev">
  <img src="https://img.shields.io/badge/🚀_LIVE_SITE-mathpal.ssajidhb.workers.dev-4f46e5?style=for-the-badge&labelColor=1e1b4b" alt="Live site" />
</a>

<br /><br />

<a href="https://workers.cloudflare.com/"><img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers" /></a>
<a href="https://developers.cloudflare.com/d1/"><img src="https://img.shields.io/badge/Cloudflare_D1-SQLite-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare D1" /></a>
<a href="https://react.dev/"><img src="https://img.shields.io/badge/React_18-61DAFB?style=for-the-badge&logo=react&logoColor=0b1220" alt="React 18" /></a>
<a href="https://vitejs.dev/"><img src="https://img.shields.io/badge/Vite_5-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite" /></a>
<a href="https://tailwindcss.com/"><img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /></a>
<a href="https://developers.cloudflare.com/workers/wrangler/"><img src="https://img.shields.io/badge/Wrangler_4-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Wrangler" /></a>

<br />

<img src="https://img.shields.io/badge/Tests-229_passing-22c55e?style=flat-square&logo=vitest&logoColor=white" alt="Tests passing" />
<img src="https://img.shields.io/badge/API_checks-49_passing-22c55e?style=flat-square&logo=checkmarx&logoColor=white" alt="API checks" />
<img src="https://img.shields.io/badge/Database-D1_migrations-4f46e5?style=flat-square&logo=databricks&logoColor=white" alt="D1 migrations" />
<img src="https://img.shields.io/badge/Supabase-removed_✅-0ea5e9?style=flat-square" alt="Supabase removed" />

<br /><br />

<a href="#-screenshots"><kbd>📸 Screenshots</kbd></a> ·
<a href="#-features"><kbd>✨ Features</kbd></a> ·
<a href="#-architecture"><kbd>🏗️ Architecture</kbd></a> ·
<a href="#-quick-start"><kbd>⚡ Quick Start</kbd></a> ·
<a href="#-deploy-to-cloudflare"><kbd>☁️ Deploy</kbd></a> ·
<a href="#-api-reference"><kbd>🔌 API</kbd></a>

</div>

---

## 📸 Screenshots

<div align="center">

### 🏠 Student Home &nbsp;·&nbsp; ➕ Practice
<img src="docs/screenshots/home.png" alt="MathPal student home with topic picker, streak and start practice button" width="49%" />
<img src="docs/screenshots/practice.png" alt="MathPal practice screen with column addition question" width="49%" />

<br /><br />

### 📊 Parent Dashboard &nbsp;·&nbsp; 📈 Progress Map
<img src="docs/screenshots/dashboard.png" alt="MathPal parent dashboard with mastery by strand, coach report and practice settings" width="49%" />
<img src="docs/screenshots/progress.png" alt="MathPal student progress mastery map" width="49%" />

<br /><br />

<details>
<summary><b>🔍 View more screens — Login, Profile Picker, Placement Quiz</b></summary>
<br />
<img src="docs/screenshots/login.png" alt="MathPal login and sign-up screen" width="49%" />
<img src="docs/screenshots/profiles.png" alt="MathPal learner profile picker with avatars" width="49%" />
<br /><br />
<img src="docs/screenshots/placement.png" alt="MathPal placement quiz" width="70%" />
</details>

</div>

---

## 🌟 About MathPal

**MathPal** is a complete, production-ready adaptive maths trainer for **Grades 1–6**. Learners practise short, confidence-building sessions with instant feedback and worked solutions, while parents and teachers get a clear dashboard with mastery heatmaps, badges, streaks and friendly coach reports.

It runs as **one Cloudflare Worker** that serves the React SPA and the entire `/api/*` backend, backed by **Cloudflare D1** (serverless SQLite) — no Supabase, no separate auth provider, no extra servers to manage.

> 🟢 **Try it live:** **[mathpal.ssajidhb.workers.dev](https://mathpal.ssajidhb.workers.dev)**

---

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 🎯 For Learners
- **Adaptive skill engine** — picks the right next skill using mastery, spaced repetition and prerequisite unlocking
- **Smart question mix** — 60% focus skill, 20% weak/due, 10% easier, 10% harder
- **Rich input types** — column addition, subtraction, multiplication, short & long division, fractions, decimals, percentages, money, time, measurement and word problems
- **Step-by-step worked solutions** after every mistake
- **Instant, kind feedback** with sound effects and level-up chimes
- **Streaks, badges & stars** to keep motivation high
- **Topic picker** — choose a topic or let MathPal decide
- **Offline answer queue** — answers sync automatically when back online

</td>
<td width="50%" valign="top">

### 👨‍👩‍👧 For Parents & Teachers
- **Parent / teacher accounts** with secure email + password login
- **Multiple learner profiles** with avatars and 4-digit PINs
- **Placement quiz** to find each child's starting level
- **Mastery by topic** heatmap on the dashboard
- **Coach reports** — AI-written when `GROQ_API_KEY` is set, otherwise a built-in rule-based report
- **Weekly reports** generated automatically by a Cloudflare Cron Trigger
- **Practice settings** — difficulty ceiling, session length, sound on/off
- **Accessibility menu** — high contrast & dyslexia-friendly font

</td>
</tr>
</table>

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Browser["🌐 Browser — React 18 SPA"]
        UI["Pages & Components<br/>(Vite + Tailwind)"]
        Client["api.js<br/>same-origin fetch"]
        Queue["IndexedDB<br/>offline queue"]
    end

    subgraph CF["☁️ Cloudflare — single Worker (mathpal)"]
        Assets["Static Assets<br/>dist/ SPA fallback"]
        API["Worker API<br/>/api/*"]
        Auth["PBKDF2 + HttpOnly<br/>session cookies"]
        Adaptive["Adaptive Engine<br/>(shared pure JS)"]
        Cron["⏰ Cron Trigger<br/>Mon 06:00 UTC"]
    end

    subgraph Data["🗄️ Storage"]
        D1[("Cloudflare D1<br/>SQLite")]
    end

    subgraph AI["🤖 Optional AI"]
        Groq["Groq API<br/>openai/gpt-oss-120b"]
    end

    UI --> Client
    Queue -. sync .-> Client
    Client -->|/api/*| API
    Client -->|/ assets| Assets
    API --> Auth
    API --> Adaptive
    API --> D1
    Cron --> D1
    API -. fallback report .-> Groq
```

### Why this setup rocks

| Layer | Choice | Why |
|---|---|---|
| 🌐 Frontend | React 18, Vite 5, React Router, Tailwind CSS, TanStack Query | Fast SPA, tiny bundle, great DX |
| ⚙️ Runtime | Cloudflare Workers (single Worker) | One deploy, global edge, zero cold-start servers |
| 🗄️ Database | Cloudflare D1 (SQLite) + SQL migrations | Relational, transactional batches, generous free tier |
| 🔐 Auth | Native Web Crypto PBKDF2 + hashed session tokens in HttpOnly cookies | No third-party auth dependency |
| 🧠 Adaptive engine | Shared pure JS between browser & Worker | Grading & mastery live server-side, unit tested |
| 🤖 Reports | Groq (OpenAI-compatible) with rule-based fallback | Reports always available, even without an API key |
| ⏰ Scheduling | Cloudflare Cron Trigger + `ctx.waitUntil()` | Summary never waits on AI; weekly reports run automatically |

> 🧹 **Supabase has been completely removed** — the `supabase/` folder, `@supabase/supabase-js` dependency, environment variables and edge functions are all gone. Every table, policy and function was migrated to D1 and the Worker API.

---

## 🧰 Tech Stack

<div align="center">

| Frontend | Backend | Tooling & Quality |
|---|---|---|
| ![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=0b1220&style=flat-square) React 18 | ![Cloudflare](https://img.shields.io/badge/Cloudflare_Workers-F38020?logo=cloudflare&logoColor=white&style=flat-square) Workers | ![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white&style=flat-square) Vite 5 |
| ![React Router](https://img.shields.io/badge/React_Router-CA4245?logo=reactrouter&logoColor=white&style=flat-square) React Router 6 | ![D1](https://img.shields.io/badge/D1_SQLite-003B57?logo=sqlite&logoColor=white&style=flat-square) D1 | ![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white&style=flat-square) ESLint 9 |
| ![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square) Tailwind CSS 3 | ![Web Crypto](https://img.shields.io/badge/Web_Crypto-PBKDF2-6366F1?style=flat-square) Web Crypto | ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white&style=flat-square) Vitest + RTL |
| ![Lucide](https://img.shields.io/badge/Lucide-Icons-000?logo=lucide&logoColor=white&style=flat-square) Lucide icons | ![Zod](https://img.shields.io/badge/Zod-3E67B1?logo=zod&logoColor=white&style=flat-square) Zod validation | ![Wrangler](https://img.shields.io/badge/Wrangler_4-F38020?logo=cloudflare&logoColor=white&style=flat-square) Wrangler 4 |
| Nunito Variable (bundled) | Groq API (optional AI reports) | Prettier · jsdom |

</div>

---

## ⚡ Quick Start

### Prerequisites
- **Node.js 18+** and npm
- A **Cloudflare account** (free tier works) for deployment

```bash
# 1️⃣ Clone & install
git clone https://github.com/sajidhussainbaloch/MathPal.git
cd MathPal
npm install

# 2️⃣ Apply D1 migrations locally (creates the local SQLite database + curriculum seed)
npm run db:migrate:local

# 3️⃣ Build the SPA and start the full stack locally with Wrangler
npm run build
npm run worker:dev
# → http://localhost:8787
```

> 💡 Want hot-reload UI development? Run `npm run dev` in one terminal (Vite on `:5173`) and `npm run worker:dev` in another. Because the app calls same-origin `/api/*`, use `npm run worker:dev` against the built assets for the full-stack local experience.

### Local secrets (optional)

Copy `.dev.vars.example` to `.dev.vars` — it's git-ignored:

```ini
GROQ_API_KEY=        # optional: AI-written coach reports; omit to use built-in rule-based reports
CRON_SECRET=         # optional: protects manual POST /api/cron/weekly-reports
```

---

## ☁️ Deploy to Cloudflare

Deployment is powered by **Wrangler** and takes three commands:

```bash
# 1️⃣ Log in to Cloudflare (opens your browser)
npx wrangler login

# 2️⃣ Create the D1 database, write its ID into wrangler.toml, apply migrations
npm run cf:setup

# 3️⃣ Build the SPA and deploy the Worker + assets + cron trigger
npm run deploy
```

That's it! Wrangler prints your live URL (for this repo: **https://mathpal.ssajidhb.workers.dev**).

### Optional secrets

```bash
# AI-written session & weekly reports (falls back to rule-based reports if unset)
npx wrangler secret put GROQ_API_KEY

# Shared secret for manually calling POST /api/cron/weekly-reports
npx wrangler secret put CRON_SECRET
```

### What `npm run cf:setup` does

1. Verifies Wrangler is authenticated.
2. Finds or creates the `mathpal-db` D1 database.
3. Writes its `database_id` into `wrangler.toml`.
4. Applies **both migrations** to the remote database:
   - `migrations/0001_init.sql` — full schema, indexes, `student_stats` view
   - `migrations/0002_curriculum.sql` — strands, 13 skills & prerequisite chain

### CI / non-interactive deploys

Set `CLOUDFLARE_API_TOKEN` (and optionally `CLOUDFLARE_ACCOUNT_ID`) in your environment, then run `npm run cf:setup && npm run deploy`.

---

## 🔌 API Reference

All endpoints live under `/api/*` on the same Worker. Authentication uses an **HttpOnly, SameSite=Lax session cookie** (also accepts `Authorization: Bearer <token>`).

| Method | Endpoint | Auth | Description |
|:---:|---|:---:|---|
| `GET` | `/api/health` | 🌐 | Service health check |
| `POST` | `/api/auth/signup` | 🌐 | Create parent/teacher account and start a session |
| `POST` | `/api/auth/login` | 🌐 | Log in with email + password |
| `POST` | `/api/auth/logout` | 🌐 | End session and clear cookie |
| `GET` | `/api/auth/me` | 🔐 | Current signed-in user |
| `GET` | `/api/curriculum` | 🔐 | Strands, skills and prerequisite chain |
| `GET` | `/api/students` | 🔐 | List the parent's learner profiles |
| `POST` | `/api/students` | 🔐 | Create a learner profile (hashed 4-digit PIN) |
| `POST` | `/api/students/login` | 🔐 | Verify a learner's PIN and return their profile |
| `PATCH` | `/api/students/:id` | 🔐 | Update grade and/or practice settings |
| `GET` | `/api/students/:id/state` | 🔐 | Mastery count, session history and settings |
| `GET` | `/api/students/:id/mastery` | 🔐 | Per-skill mastery rows |
| `POST` | `/api/students/:id/placement` | 🔐 | Save placement quiz seeds, grade and session |
| `POST` | `/api/sessions` | 🔐 | Start a practice session |
| `POST` | `/api/questions` | 🔐 | Store a generated question before it is shown |
| `POST` | `/api/attempts` | 🔐 | Server-side grading + adaptive mastery update (idempotent) |
| `POST` | `/api/sessions/:id/finish` | 🔐 | Close session, compute score, award badges, trigger coach report |
| `GET` | `/api/reports` | 🔐 | Fetch session/weekly coach reports |
| `POST` | `/api/reports/generate` | 🔐 | Generate a report on demand |
| `GET` | `/api/dashboard` | 🔐 | Aggregated parent/teacher dashboard payload |
| `POST` | `/api/cron/weekly-reports` | 🔑 | Manual cron trigger (`x-cron-secret`) |

🔐 = signed-in parent/teacher (and ownership-checked) &nbsp;·&nbsp; 🔑 = `CRON_SECRET` header &nbsp;·&nbsp; 🌐 = public

---

## 🗄️ Database Schema (Cloudflare D1)

| Table | Purpose |
|---|---|
| `users` | Parent / teacher accounts (email, PBKDF2 password hash, role) |
| `auth_sessions` | Hashed session tokens with 30-day expiry |
| `students` | Learner profiles (PIN hash, grade, avatar, JSON settings) |
| `strands` / `skills` / `skill_prerequisites` | Seeded curriculum & unlocking graph |
| `sessions` | Practice, placement and review sessions |
| `questions` | Generated prompts + correct answers (server-side grading source of truth) |
| `attempts` | Every graded answer with step errors, timing and hints |
| `skill_mastery` | EMA mastery score, signed streak, review schedule |
| `error_patterns` | Counts of named mistakes per skill (e.g. `forgot_carry`) |
| `ai_reports` | Session & weekly coach reports (AI or rule-based fallback) |
| `achievements` | Earned badge keys |
| `student_stats` *(view)* | Total practice time and sessions per student |

Reset local data anytime:

```bash
npm run db:reset:local && npm run db:migrate:local
```

---

## 🧪 Testing

```bash
npm run test    # ✅ 44 test files · 229 tests passing (Vitest + React Testing Library)
npm run lint    # ✅ ESLint clean
npm run build   # ✅ Production Vite build
```

**What's covered**
- 🧮 Question generators & column layouts for every operation
- ⌨️ Column-entry interaction, carry/borrow and grading UI
- 🧠 Adaptive mastery EMA, error classification, skill tree unlocking & mix weights
- 📝 Placement engine & seeding
- 🤖 AI report schema, anonymized payload guard, prompts and fallback reports
- 🔥 Streaks, achievements, offline queue, settings & mastery colour helpers

**End-to-end verified**
- ✅ 49 live API assertions against the deployed Worker + remote D1 (auth, ownership isolation, idempotent attempts, grading, badges, reports, dashboard, settings, logout, cron guard, SPA fallback)
- ✅ Full browser flow in headless Chromium: sign up → add child → PIN login → placement → home → practice → progress → dashboard → sign out

---

## 📁 Project Structure

```text
MathPal/
├── 🧩 src/
│   ├── pages/                  # Login, ProfilePicker, Home, Placement, Practice, Summary, Progress, Dashboard
│   ├── components/             # Brand, AppHeader, AccessibilityMenu
│   ├── features/
│   │   ├── practice/           # Question generators, layouts, input components, worked solutions
│   │   └── placement/          # Placement quiz engine
│   └── lib/
│       ├── adaptive/           # Mastery EMA, error patterns, skill tree
│       ├── aiReport/           # Report payload, prompt, Zod schema, fallback
│       ├── api.js              # Tiny same-origin API client
│       ├── offlineQueue.js     # IndexedDB attempt queue
│       └── strandVisuals.js    # Topic emoji/colour + avatar helpers
├── ⚙️ worker/
│   ├── index.js                # Fetch router + scheduled cron handler
│   ├── lib/                    # http, auth (PBKDF2/cookies), db helpers, report generation
│   └── routes/                 # auth, students, learning (sessions/questions/attempts/reports/dashboard)
├── 🗄️ migrations/
│   ├── 0001_init.sql           # D1 schema + indexes + student_stats view
│   └── 0002_curriculum.sql     # Strands, skills, prerequisites seed
├── 🚀 scripts/cloudflare-setup.mjs  # One-command D1 provisioning
├── 🖼️ docs/screenshots/        # README screenshots
├── wrangler.toml               # Worker, static assets, D1 binding, cron trigger
└── index.html                  # Vite entry
```

---

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run worker:dev` | Run the Worker + D1 + built SPA locally with Wrangler |
| `npm run db:migrate:local` | Apply D1 migrations to the local database |
| `npm run db:reset:local` | Wipe and re-seed the local database |
| `npm run db:migrate:remote` | Apply D1 migrations to production D1 |
| `npm run cf:setup` | Create D1, patch `wrangler.toml`, apply remote migrations |
| `npm run deploy` | Build and deploy with Wrangler |
| `npm run test` | Run Vitest suite |
| `npm run test:watch` | Vitest in watch mode |
| `npm run lint` | Run ESLint |

---

## 🗺️ Roadmap

- [x] Adaptive practice engine with spaced repetition
- [x] Grades 1–6 question generators & multiple input types
- [x] Parent/teacher dashboard, badges, streaks & coach reports
- [x] Offline attempt queue with idempotent sync
- [x] Migrate backend from Supabase to Cloudflare Workers + D1
- [x] Redesigned, accessible, responsive UI
- [x] One-command Cloudflare provisioning + deployment
- [ ] Re-enable division skills in the practice mix (temporarily disabled in `ENABLED_OPERATION_KEYS`)
- [ ] Multi-digit × multi-digit column multiplication layout
- [ ] Per-skill practice history timeline

---

<div align="center">

### 💜 Built with care for curious minds

<a href="https://mathpal.ssajidhb.workers.dev">
  <img src="https://img.shields.io/badge/Try_MathPal_Now-4f46e5?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Try MathPal now" />
</a>

<br /><br />

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,24&height=140&section=footer&animation=twinkling" alt="Footer wave" width="100%" />

</div>
