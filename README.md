# FitForm

**FitForm — AI Exercise Rep Counter and Posture Coach** is a browser-first fitness application for
local pose tracking, movement-based repetition counting, exercise guidance, workout history, and
optional AI-generated weekly plans.

## What works in this implementation

- React dashboard with workout selection, live workout, history, analytics, AI planner, settings, and
  help routes.
- Permission-gated webcam preview with MediaPipe Pose Landmarker and a Canvas skeleton overlay.
- Local landmark visibility checks, joint-angle calculation, and state-machine counters for squats,
  push-ups, and jumping jacks.
- Exercise-specific posture cues and throttled browser speech feedback.
- Start, pause, resume, and finish workout sessions; versioned, schema-validated localStorage for
  workout summaries, plans, and settings.
- Recharts analytics calculated from saved workout records.
- Express planner proxy for Google's Gemini 3.5 Flash-Lite free tier, with request/rate/size limits
  and strict input/output validation.
- A server-configured admin sign-in protects every application page and the planner API. Passwords
  are stored only as scrypt hashes; signed-in state uses an HTTP-only session cookie.
- Privacy boundary: webcam frames and body images are not sent to Gemini. The frontend submits only
  fitness preferences; the Gemini key remains in the API process.

Pose thresholds are starting heuristics, not universal or medically validated values. Real-world
accuracy depends on view angle, lighting, clothing, device performance, and landmark visibility.

## Requirements

- Node.js 22.12+ and npm 10+
- A modern browser for camera access (localhost is a secure context; deployed camera access requires
  HTTPS)
- Optional: a Gemini API key from Google AI Studio for free-tier workout planning

## Install and run

From the project root:

```powershell
npm install
Copy-Item apps\web\.env.example apps\web\.env
Copy-Item apps\api\.env.example apps\api\.env
npm run dev
```

Open `http://localhost:5173`. The Express health endpoint is `http://localhost:3001/api/health`.
Vite proxies `/api` requests to Express. Before using FitForm, configure the admin account as
described below. The API health check remains public; application pages and planner requests require
the admin session. Plan generation returns a clear configuration error until Gemini is configured.

### Admin sign-in configuration

The API intentionally has no default username or password. Generate a password hash from an
interactive terminal (the password is not echoed):

```powershell
npm run admin:hash --workspace=@fitform/api
```

Copy the printed hash into `ADMIN_PASSWORD_HASH` in `apps/api/.env`, choose an `ADMIN_USERNAME`, and
generate a long session secret:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Put that value in `ADMIN_SESSION_SECRET`. The three admin settings must be configured together;
restart the API after changing them. `ADMIN_SESSION_TTL_SECONDS` defaults to 28800 (8 hours), with
allowed values from 300 to 86400 seconds. The login endpoint applies a per-process limit of five
attempts per 15 minutes. Sessions use HTTP-only, SameSite Strict cookies, and mutating requests are
checked against `CLIENT_ORIGIN`. Use HTTPS in production.

The API uses Express's in-memory session store for this single-instance academic prototype. It
loses sessions on restart and is not suitable for a horizontally scaled or public production
deployment; use a maintained shared session store before deploying at scale. Do not commit
`apps/api/.env` or share its generated values.

### Free Gemini planner configuration

Create a key in [Google AI Studio](https://aistudio.google.com/api-keys), then edit `apps/api/.env`
only:

```dotenv
GEMINI_API_KEY=your_real_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

The default model supports JSON responses and has free-tier usage subject to Google's current limits
and regional/account availability. Google states free-tier submitted content may be used to improve
its products, so never include sensitive personal or medical information. Keep this key only in
`apps/api/.env`; never put it in `apps/web/.env`, prefix it with `VITE_`, commit it, or paste it into
chat. If an API token has been exposed, revoke it and create a replacement.

Kaggle username/API tokens are for Kaggle platform access and are not a configured Gemini inference
endpoint. FitForm does not use Kaggle credentials.

## Commands

| Command                                       | Purpose                                            |
| --------------------------------------------- | -------------------------------------------------- |
| `npm run dev`                                 | Start the frontend and API together                |
| `npm run dev:web`                             | Start Vite only                                    |
| `npm run dev:api`                             | Start Express only                                 |
| `npm run build`                               | Create the production frontend bundle              |
| `npm run test`                                | Run unit and API contract tests                    |
| `npm run lint`                                | Run ESLint                                         |
| `npm run format:check`                        | Verify Prettier formatting                         |
| `npm run format`                              | Apply Prettier formatting                          |
| `npm run admin:hash --workspace=@fitform/api` | Generate an interactive scrypt admin password hash |

## Privacy and limitations

- Camera capture and pose inference are browser-side. The current Lite Pose model and MediaPipe WASM
  are downloaded from public CDNs when a workout page is first opened; video frames are not uploaded.
- Only the planner preference form is sent through the API proxy to Gemini. Do not enter sensitive
  medical or identifying information in optional preferences; free-tier submitted content may be
  used by Google to improve its products.
- Workout summaries and plans are stored in browser localStorage. They are device/browser scoped,
  user-readable, not encrypted, and not synchronized. Clearing site data removes them.
- This project provides general exercise guidance, not medical advice or injury diagnosis. Stop if you
  experience pain or dizziness.
- Automated tests use controlled landmarks and mocked provider responses. Physical webcam/browser
  validation and live Gemini account/model validation still need to be done on the target machine.

## Project layout and reports

- `apps/web` — React + Vite client, camera, exercise logic, local storage, and charts
- `apps/api` — isolated Express proxy and Gemini integration
- `packages/contracts` — shared Zod request, plan, and persisted-record schemas
- `docs/architecture.md` — architecture, stack analysis, data flows, design tokens, and trade-offs
- `docs/SRS.md`, `docs/USE_CASES.md`, `docs/TEST_CASES.md`, `docs/USER_GUIDE.md`
- `docs/FINAL_REPORT.md` — report source; see the formatted [Word report](docs/FitForm_Final_Report.docx)
- `docs/PRESENTATION.md` — slide source; see the editable [PowerPoint deck](docs/FitForm_Presentation.pptx)
- `docs/TEAM_CONTRIBUTION.md`

See [docs/architecture.md](docs/architecture.md) for module ownership, folder details, and security
boundaries.
