# FitForm architecture and technology decisions

**Project A-18 · Shoaib Akhtar's Team · Implemented architecture**

FitForm is a browser-first fitness coach. The webcam, pose inference, movement logic, immediate coaching,
and session summaries stay on the user's device. The Express service verifies a server-configured admin
session and accepts validated, non-image requests for Google Gemini plan generation. Live physical
webcam testing and authenticated Gemini provider testing remain environment-dependent verification items.

## 1. Technology analysis and selection

| Technology                 | Decision and purpose                                                                                                | Why it fits / scope boundary                                                                                                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                      | Builds the component-based interface and interactive screens.                                                       | Reusable UI is a good fit for camera, workout, and analytics screens.                                                                                                                         |
| Vite                       | Provides the frontend dev server and production bundler.                                                            | Fast feedback and native ES modules suit a modular JavaScript SPA.                                                                                                                            |
| JavaScript (ES6+)          | Uses JavaScript modules and JSX across the project.                                                                 | Matches the requested stack; runtime schemas validate external data.                                                                                                                          |
| Tailwind CSS               | Tailwind CSS 3.4 through its PostCSS plugin.                                                                        | Utility classes and semantic theme tokens provide the warm ivory, ink, and bronze design system; v3 uses the stable config/PostCSS integration.                                               |
| React Router DOM           | Routes the application shell, workout flow, and module pages.                                                       | Supports clear page/layout boundaries without another routing framework.                                                                                                                      |
| Lucide React               | Provides accessible, consistent interface icons.                                                                    | Tree-shakeable SVG icons; decorative icons are hidden from assistive technology.                                                                                                              |
| Recharts                   | Renders dashboard and analytics charts from saved workout records.                                                  | React-native charts suit session summaries; route-level lazy loading keeps chart code out of the initial page.                                                                                |
| MediaPipe Tasks Vision     | `@mediapipe/tasks-vision` Pose Landmarker runs in the browser.                                                      | Keeps image inference local; the pose model/WASM are fetched from public CDNs, but video is not uploaded.                                                                                     |
| Browser MediaDevices API   | `getUserMedia` requests permissioned webcam access.                                                                 | Native API; requires a secure context (localhost or HTTPS) and explicit user consent.                                                                                                         |
| HTML Canvas API            | Draws a skeleton overlay on the mirrored webcam preview.                                                            | Native, low-overhead rendering surface; frames are not stored or uploaded.                                                                                                                    |
| Joint-angle algorithms     | Derive selected angles from visibility-validated normalized landmarks.                                              | Deterministic geometry supports explainable feedback and movement transitions.                                                                                                                |
| Exercise state machines    | Track per-exercise movement phases and valid rep transitions.                                                       | Explicit transitions prevent counting incomplete movement cycles and are unit-testable.                                                                                                       |
| Landmark visibility checks | Reject movement updates when required landmarks are missing or low-confidence.                                      | Prevents unreliable angles and counts; thresholds are configurable starting heuristics.                                                                                                       |
| Posture analysis rules     | Evaluate implemented movement angles/alignment and emit structured cues.                                            | Immediate deterministic feedback stays local; it is not medical diagnosis.                                                                                                                    |
| Node.js + Express.js       | Runs the separate API proxy, admin session login, and health endpoint.                                              | Protects provider credentials and centralizes authentication, validation, rate limiting, and error responses.                                                                                 |
| express-session + scrypt   | Stores a server-side admin session and verifies the configured password hash.                                       | Provides an HTTP-only cookie session without a user database or plaintext password; the in-memory store is prototype-only.                                                                    |
| Gemini Developer API       | Generates preference-based weekly plans through the server proxy using the free-tier `gemini-3.5-flash-lite` model. | Only validated fitness preferences are sent; frames and landmarks remain local. Free-tier usage limits and Google's data-improvement policy apply.                                            |
| Environment variables      | Frontend uses public `VITE_API_BASE_URL`; API uses server-only settings.                                            | Separates runtime configuration from code. Vite variables are public; secrets stay server-side.                                                                                               |
| Zod                        | Shared contracts validate API input/output, environment, and local persisted data.                                  | JavaScript has no compile-time checks; runtime schemas protect all external-data boundaries.                                                                                                  |
| localStorage               | Stores versioned settings, saved plans, and compact completed-workout summaries.                                    | Meets the local-first requirement without a database; data is device-scoped and user-readable.                                                                                                |
| Git + GitHub               | Use for source control, reviews, and team integration.                                                              | Small, focused branches and reviewed pull requests support five contributors. This workspace did not contain a Git repository at scaffold time; initialize/connect it when the team is ready. |
| VS Code                    | Use as the team's editor and local debugging environment.                                                           | Fits the React/Node workflow and supports shared lint/format tooling.                                                                                                                         |
| npm                        | Use npm workspaces to manage the web and API packages from one root.                                                | One lockfile and consistent scripts, while keeping browser and server dependencies separated.                                                                                                 |
| ESLint                     | Use flat config for JavaScript, React Hooks rules, and React Fast Refresh.                                          | Catches correctness issues consistently across both workspaces.                                                                                                                               |
| Prettier                   | Use one checked-in formatting policy.                                                                               | Reduces style-only review noise across contributors.                                                                                                                                          |

### Deliberately not included

- No database, cloud storage, external authentication provider, Redux, CSS-in-JS, or UI component
  framework: one server-configured admin account needs no user database; other state stays local.
- No extra AI SDK: the Gemini REST API is called server-side with the built-in Node fetch API.
- No server-side computer vision or image-upload endpoint: inference stays in the browser.
- No extra state-management library yet: use component state and focused hooks/contexts until real shared
  state warrants another dependency.
- No charting, component library, or global-state dependency beyond the requested stack.
- No database, cloud identity, or account synchronization: those conflict with the current
  localStorage-first academic scope and would add unneeded deployment work.

## 2. System architecture

### Layer responsibilities and communication

1. **Presentation layer** — React pages, layouts, and reusable accessible components. Displays application
   state and forwards user actions; it does not calculate pose or call Gemini directly.
2. **Application logic layer** — Feature hooks/use cases coordinate a workout lifecycle, connect services,
   and expose view-ready state. It owns no DOM rendering or low-level landmark geometry.
3. **Computer vision layer** — Requests camera permission, owns the video stream and Pose Landmarker
   lifecycle, runs inference locally, and emits timestamped landmarks. Canvas renders a skeleton overlay.
   Camera teardown must stop every media track.
4. **Exercise intelligence layer** — Validates landmark visibility, derives joint angles, recognizes the
   selected exercise, updates a per-exercise state machine, counts completed reps, and emits posture cues.
   It consumes landmarks and timestamps, not image frames.
5. **AI integration layer** — Collects/normalizes fitness preferences in the web client and calls the API
   proxy through a Zod-validated JSON contract. It receives a validated plan; it never receives webcam
   media.
6. **Data persistence layer** — Centralized localStorage service validates a versioned data envelope and
   stores settings, plans, and completed-session summaries. Parse/quota errors are exposed in the UI;
   corrupt source data is not silently deleted. Raw frames and secrets are excluded.
7. **API proxy layer** — Express validates the admin session and same-origin mutations, validates
   request bodies and server configuration, invokes Gemini with the server-only API key, validates the
   structured model output, and returns a stable JSON error/success contract. It does not accept image
   or video payloads.

### Admin authentication flow

All application routes are guarded by a session check before local app data is loaded. The login route
verifies one configured username and a scrypt password hash, regenerates the session ID after
successful authentication, and issues an HTTP-only, SameSite Strict cookie. The API independently
protects planner requests; logout destroys the server session. The health endpoint and auth session
status endpoint remain public and reveal no credential values. There is no default admin account.

### Primary workout processing flow

```mermaid
flowchart LR
    A[Webcam] --> B[MediaPipe Pose Detection]
    B --> C[Body Landmarks]
    C --> D[Joint Angle Calculation]
    D --> E[Exercise Recognition]
    E --> F[Rep Counter]
    F --> G[Posture Analysis]
    G --> H[Visual and Voice Feedback]
    H --> I[Workout Session Storage]
    I --> J[Dashboard Analytics]
```

The video frame is consumed only by browser-side pose inference and preview rendering. Landmark
confidence/visibility and timestamps travel to the deterministic exercise logic; a loss of required
landmarks should pause counting and explain the limitation rather than infer a rep.

### AI planner flow

```mermaid
flowchart LR
    A[User Fitness Preferences] --> B[React Frontend]
    B -->|Validated JSON preferences only| C[Express API Proxy]
    C --> D[Google Gemini API]
    D -->|Structured JSON| C
    C --> E[Response Schema Validation]
    E --> F[Personalized Weekly Workout Plan]
    F --> G[localStorage]
```

**Privacy boundary:** no webcam frames, body images, or raw video are sent to Gemini. The planner request
contains only the minimum preference fields required for plan generation. The proxy caps body size,
rate-limits requests, validates inputs, keeps the Gemini key server-side, validates model output and
preference constraints, and returns a non-sensitive error when the provider fails.

## 3. Folder structure

```text
FitForm/
├── apps/
│   ├── web/
│   │   ├── public/
│   │   ├── src/
│   │   │   ├── app/                 # App composition, lazy routes
│   │   │   ├── assets/              # Global Tailwind/CSS tokens
│   │   │   ├── components/ui/       # Reusable page heading and empty-state UI
│   │   │   ├── config/              # Public Vite environment
│   │   │   ├── contexts/            # App data and authentication providers
│   │   │   ├── features/
│   │   │   │   ├── aiPlanner/       # Preference form and weekly plan cards
│   │   │   │   ├── camera/          # Permission flow, preview and local pose hook
│   │   │   │   ├── dashboard/       # Analytics calculations and chart data
│   │   │   │   ├── exercise/
│   │   │   │   │   ├── algorithms/  # Squat, push-up and jumping-jack state machines
│   │   │   │   │   ├── geometry.js  # Joint-angle and distance functions
│   │   │   │   │   └── landmarks.js # Visibility validation and indices
│   │   │   │   └── posture/         # Feedback rules and voice cooldown
│   │   │   ├── layouts/             # Responsive global navigation/layout
│   │   │   ├── pages/               # Login, dashboard, workout, planner, history, etc.
│   │   │   ├── services/
│   │   │   │   ├── api/             # Same-origin HTTP client
│   │   │   │   ├── camera/          # MediaPipe loader and Canvas renderer
│   │   │   │   └── storage/         # Versioned localStorage service
│   │   │   ├── utils/               # Date, duration and display helpers
│   │   │   └── tests/               # Frontend unit tests (co-located by feature)
│   │   ├── .env.example
│   │   ├── index.html
│   │   ├── postcss.config.js
│   │   ├── tailwind.config.js
│   │   └── vite.config.js
│   └── api/
│       ├── src/
│       │   ├── config/              # Validated server environment
│       │   ├── middleware/          # Request validation and centralized errors
│       │   ├── routes/              # Health, admin auth, and planner routes
│       │   ├── services/gemini/     # Server-only Gemini plan generation
│       │   ├── utils/               # Safe API error type
│       │   ├── app.js               # Express composition
│       │   └── server.js            # Process startup
│       ├── tests/                   # API unit/integration tests
│       └── .env.example
├── packages/contracts/              # Shared Zod plans, preferences, persisted records
├── docs/
│   ├── architecture.md
│   ├── diagrams/
│   └── decisions/
├── vitest.config.js
├── eslint.config.js
├── package.json
└── package-lock.json
```

The frontend is feature-oriented above shared components and services. Shared Zod contracts live in a
small third workspace to avoid schema drift. The API is a separate package so server credentials and
dependencies cannot leak into the browser bundle. Recharts and MediaPipe are route-lazy-loaded so the
dashboard does not download the pose runtime.

## 4. Module readiness and boundaries

| Module                   | Planned owner                                                    | Boundary                                                                                                                        |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1. Webcam pose detection | Member 3 (computer vision) with Member 4 (camera UI integration) | Camera service owns permission/stream; pose service emits landmarks; canvas draws the overlay.                                  |
| 2. Exercise rep counting | Member 2                                                         | Pure geometry, visibility checks, exercise recognition, and independent state machines for squats, push-ups, and jumping jacks. |
| 3. Posture feedback      | Member 3                                                         | Consumes validated exercise/landmark signals; emits structured visual and voice cues.                                           |
| 4. Workout history       | Member 4                                                         | Persists session summaries via the storage service and presents analytics with Recharts.                                        |
| 5. AI workout planner    | Member 5                                                         | Preferences UI/client request plus validated server proxy/Gemini integration and plan persistence.                              |

These are recommended ownership assignments for team collaboration; they do not represent verified
individual contribution history.

## 5. Dependency list

### Web runtime

- `react`, `react-dom` — component UI and browser renderer
- `react-router-dom` — client-side routing
- `lucide-react` — icons
- `recharts` — dashboard and analytics charts
- `@mediapipe/tasks-vision` — local Pose Landmarker inference

### Web build and styling

- `vite`, `@vitejs/plugin-react` — dev server, bundler, and React transform
- `tailwindcss` 3.4, `postcss`, `autoprefixer` — utilities, theme configuration, and CSS processing

### API runtime

- `express` — HTTP API and proxy boundary
- `express-session` — HTTP-only admin cookie sessions (default in-memory store for the prototype)
- Node.js `crypto.scrypt` — password hashing and verification without a third-party auth package
- Node.js `fetch` — server-side Gemini REST API client; no extra AI SDK dependency
- `express-rate-limit` — per-process login and planner request rate limiting
- `zod` — shared contracts, environment, request, response, and storage validation
- `dotenv` — local server environment loading
- `cors` — explicit frontend-origin policy for local/deployed cross-origin configurations

### Shared development tools

- `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`
- `prettier`
- `concurrently` — starts the independent web and API development processes together
- `vitest` — unit and API contract tests
- `supertest` — API HTTP integration tests

React, Vite, Router, charting, icon, and MediaPipe packages are web-workspace dependencies. Express,
session handling, rate limiting, dotenv, and CORS are API-workspace dependencies. The Gemini API is
called via Node's built-in `fetch`. The
contracts package owns shared Zod schemas. No computer-vision computation is placed in the server
package.

## 6. Environment, API and security configuration

| Setting                               | Location        | Exposure                                                                    |
| ------------------------------------- | --------------- | --------------------------------------------------------------------------- |
| `VITE_API_BASE_URL=/api`              | `apps/web/.env` | Public; bundled into the browser when referenced.                           |
| `PORT=3001`                           | `apps/api/.env` | Server process only.                                                        |
| `HOST=127.0.0.1`                      | `apps/api/.env` | Bind address; configure deliberately for a deployment.                      |
| `CLIENT_ORIGIN=http://localhost:5173` | `apps/api/.env` | Server CORS allowlist.                                                      |
| `GEMINI_API_KEY=...`                  | `apps/api/.env` | Secret; server process only, never Vite-prefixed or returned to the client. |
| `GEMINI_MODEL=gemini-3.5-flash-lite`  | `apps/api/.env` | Server-only model ID; choose a currently available Gemini model.            |
| `ADMIN_USERNAME=...`                  | `apps/api/.env` | Single server-configured login name; not a public client setting.           |
| `ADMIN_PASSWORD_HASH=...`             | `apps/api/.env` | scrypt hash generated by `npm run admin:hash --workspace=@fitform/api`.     |
| `ADMIN_SESSION_SECRET=...`            | `apps/api/.env` | Random server-only session signing secret, at least 32 characters.          |
| `ADMIN_SESSION_TTL_SECONDS=28800`     | `apps/api/.env` | Session lifetime; optional, 300–86400 seconds.                              |

The checked-in examples contain placeholders only. Copy the two `.env.example` files to `.env` in their
respective app folders. `.gitignore` excludes local env files while allowing example files. Before
deployment, use the hosting platform's secret manager, restrict CORS to the deployed origin, use HTTPS,
and rotate any key that was accidentally exposed.

The API validates environment variables at startup, requires the three admin settings as a group,
limits JSON bodies to 50 KB, limits login to five and planner requests to six per 15 minutes per
process, validates input and provider output, and returns a consistent JSON error envelope. Admin
sessions use an HTTP-only, SameSite Strict cookie; mutating browser requests are checked against the
configured client origin. Missing Gemini configuration returns a clear 503 without leaking key details.
Never return raw provider errors, prompts containing secrets, or credentials to clients. Health status
does not depend on configuring an admin or Gemini. Free-tier rate limits and model availability can
vary by account and region; Gemini free-tier prompts may be used to improve Google's products, so
avoid sensitive input. Express's in-memory session store and the in-memory
rate limiters are for the single-instance academic prototype; replace them with maintained shared
services before horizontally scaling or public deployment.

Storage uses the centralized `fitform.app-data` key with schema version 1. Treat localStorage as
user-readable and fallible: validate values on read, surface parse/quota errors, keep summaries
compact, and never persist images, raw video, API keys, or sensitive provider credentials. Corrupt
data remains untouched so users can recover it; unsupported schema versions show a warning.

## 7. UI/UX design system

The Tailwind theme and CSS custom properties establish tokens without adding an external component or
font service. Use semantic token names in components rather than scattering raw colors.

| Token            | Value     | Use                             |
| ---------------- | --------- | ------------------------------- |
| `canvas`         | `#F6F1E8` | Warm ivory app background       |
| `surface`        | `#FFFDF9` | Cards and navigation            |
| `surface-raised` | `#F0E8DB` | Elevated/interactive surfaces   |
| `accent`         | `#A9793D` | Bronze accent and active state  |
| `accent-strong`  | `#D4B27C` | Warm hover/high-emphasis accent |
| `text`           | `#121A2C` | Deep navy primary text          |
| `muted`          | `#586276` | Slate secondary text            |
| `border`         | `#E5DAC8` | Warm dividers and outlines      |
| `danger`         | `#A8423C` | Error/destructive state         |
| `warning`        | `#8B6226` | Accessible amber guidance       |

- **Typography:** Georgia-style serif display headings with a system sans body stack; no remote font
  dependency.
- **Spacing:** Tailwind's 4px-based default scale; prefer consistent increments (4, 8, 12, 16, 24, 32px).
- **Radius:** 8px controls, 12px inputs, 16px cards, 9999px pills.
- **Shadows:** soft warm elevation; use borders for most separation and a visible bronze focus ring.
- **Components:** compose small functional components; keep state and domain logic out of visual primitives.
- **Accessibility/responsiveness:** semantic landmarks, keyboard operability, visible focus, labels,
  contrast-aware text, responsive layouts, reduced-motion support, and text alternatives to color/icons.

## 8. Engineering and team working agreements

- Keep UI, application orchestration, vision, exercise rules, network calls, and persistence in their
  respective layers; prefer pure functions for angles and exercise transitions.
- Use camelCase for JavaScript values/functions, PascalCase for React components, and clear feature names.
- Validate browser storage, user input, environment variables, and all network/model output at boundaries.
- Propagate actionable errors; do not replace failed camera/AI/storage operations with success-looking data.
- Keep commits and pull requests focused, use descriptive imperative commit subjects, and require review
  from the owning module plus the technical lead for cross-layer changes.

### Five-member responsibility matrix

| Member   | Role                                             | Owns                                                                                                      | Integration responsibility                                                                  |
| -------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Shoaib   | Technical Lead, Architecture and Integration     | Cross-layer contracts, architecture, integration, release readiness                                       | Approves interfaces, resolves conflicts, reviews integration PRs, and keeps scope aligned.  |
| Member 2 | Exercise Detection and Rep Counting              | Pose-landmark consumption, angle helpers, exercise recognition, squat/push-up/jumping-jack state machines | Publishes timestamped rep/state contracts; coordinates camera inputs with Member 4.         |
| Member 3 | Posture Analysis and Voice Feedback              | Posture rules, feedback cues, visual/voice output behavior                                                | Consumes validated exercise signals; documents cue shape and accessibility behavior.        |
| Member 4 | Frontend and Dashboard                           | Shared UI/layout, responsive pages, workout-history presentation and analytics                            | Integrates feature hooks into routes and owns the dashboard/storage presentation boundary.  |
| Member 5 | Gemini AI Integration, Testing and Documentation | Preference/plan schemas, Gemini proxy path, test strategy, API and user documentation                     | Keeps keys server-side, validates model output, and coordinates contract tests with Shoaib. |

Owners collaborate on interfaces; ownership is not permission to bypass the shared architecture or land
unreviewed cross-layer changes.

## 9. Architecture decisions and trade-offs

1. **Local-first pose inference:** gives low-latency feedback and avoids uploading body images; it depends
   on browser/device performance and camera permission, so lower-end hardware needs profiling and graceful
   frame-rate handling.
2. **Express proxy and a single configured admin account:** protects the Gemini key, gates the whole
   application without introducing a database or identity provider, and centralizes validation; the
   API must run alongside the client, and its in-memory sessions are intentionally prototype-only.
3. **localStorage instead of a database:** minimizes setup and meets the project requirement; data is
   device/browser scoped, quota-limited, and not synchronized or backed up. Add a backend persistence layer
   only if cross-device accounts become a confirmed requirement.
4. **Tailwind 3.4 instead of Tailwind 4:** the requested stack has a well-understood PostCSS/config-based
   setup; this avoids introducing a version migration/configuration surprise. Revisit only as a deliberate
   upgrade with the PostCSS/Vite integration revalidated.
5. **JavaScript plus Zod instead of TypeScript:** honors the requested language while retaining runtime
   safeguards for untrusted data; static type guarantees are lower, so keep modules small and contracts
   explicit.
6. **npm workspaces with split apps:** shares scripts and lockfile while isolating browser/server
   dependencies; workspace conventions must be followed when adding packages.
7. **No global state library or UI kit:** avoids early coupling and keeps the foundation lean; reassess
   after real cross-route state and repeated interaction patterns appear.
8. **Heuristic exercise thresholds:** angle/width thresholds are explicit constants and are tested
   using controlled landmarks; they are not calibrated for every person or camera view. Treat feedback
   as general guidance, and do not claim medical-grade accuracy.
9. **External model assets:** MediaPipe WASM/model assets are loaded from public CDN/storage URLs when
   camera features are opened. Frames remain local, but model downloads need an internet connection.

## 10. Setup and verification status

1. Install Node.js 22.12+ and npm 10+.
2. From the project root, run `npm install`.
3. Copy `apps/web/.env.example` to `apps/web/.env` and `apps/api/.env.example` to `apps/api/.env`.
4. Generate a password hash with `npm run admin:hash --workspace=@fitform/api`, then set
   `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, and a random `ADMIN_SESSION_SECRET` in `apps/api/.env`.
5. Run `npm run dev`; sign in at `http://localhost:5173` and verify the API health page at
   `http://localhost:3001/api/health`.
6. To use free-tier plan generation, set `GEMINI_API_KEY` and a supported `GEMINI_MODEL` in
   `apps/api/.env`, then restart the API.
7. Run `npm run test`, `npm run lint`, `npm run format:check`, and `npm run build`.
8. Test a real webcam with a supported browser and verify provider/model availability before a live demo.
9. Create/connect the team's GitHub repository and agree branch/review rules before collaboration.

**Verification record:** the current automated suite uses deterministic landmark fixtures and mocked
provider responses. See `docs/TEST_CASES.md` for manually pending checks. No physical webcam session or
live Gemini API call is claimed as tested.
