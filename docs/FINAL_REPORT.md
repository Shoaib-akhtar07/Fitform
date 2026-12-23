# FitForm — Final Project Report

**Project A-18 · AI Exercise Rep Counter and Posture Coach**  
**Team:** Shoaib Akhtar, Member 2, Member 3, Member 4, Member 5  
**Report status:** Implementation report for the current prototype. Update after physical webcam and
live-provider evaluation; do not treat these results as clinical validation.

## 1. Introduction

FitForm is a browser-based exercise companion that combines local pose tracking, rule-based repetition
counting and form cues, local workout records, analytics, and an optional AI-generated weekly plan.
Its design deliberately keeps webcam frames on the user's device and isolates the Gemini credential
behind a server API.

## 2. Background

Pose-estimation systems identify body landmarks from images or video. MediaPipe Pose Landmarker makes
landmark inference available in a web runtime [1]. FitForm derives joint angles from the normalized
landmarks and applies deterministic movement state machines. This architecture is distinct from
uploading video for remote inference: the browser performs the visual processing and the AI planner
receives preference fields only.

## 3. Problem statement

Users exercising at home may not have immediate feedback on movement completion or selected form
conditions. A browser tool can offer simple feedback and a local activity history, but camera
position, visibility, hardware, and body variation make universal accuracy claims inappropriate.

## 4. Objectives

- Detect a pose locally through a permissioned browser camera.
- Count complete cycles for squats, push-ups, and jumping jacks.
- Give immediate, rule-derived visual and optional spoken cues.
- Store completed workout summaries and calculate progress views.
- Generate a seven-day plan only through a validated server-side Gemini integration.
- Document privacy, limitations, and testing evidence clearly.

## 5. Scope

The prototype implements the requested routes, live webcam pipeline, exercise detectors, feedback,
local history/analytics, and AI planner boundary. It has no end-user accounts, cloud synchronization,
medical diagnosis, server-side vision, or database. An admin-only sign-in protects the prototype.
Real camera/model and live Gemini account testing are external acceptance steps.

## 6. Related work and existing-system analysis

BlazePose research describes on-device real-time body-pose tracking as a computer-vision approach [2].
The chosen web platform exposes user-consented camera input through `getUserMedia` [3]. FitForm's
contribution is a small academic integration of browser inference, explicit exercise state machines,
local persistence, and a privacy-separated plan-generation proxy; it does not claim a new pose model
or compare its accuracy against commercial products.

## 7. Proposed system

The browser captures a video stream only after explicit user action, runs MediaPipe, renders the
skeleton on a canvas, and sends visible landmarks to deterministic exercise logic. Completed sessions
are stored locally and used to calculate dashboard charts. A separate form submits bounded fitness
preferences to Express, which validates the request, calls Gemini when configured, validates the
seven-day JSON response, and returns it for optional local saving.

## 8. Requirements analysis

Functional and non-functional requirements are documented in [SRS.md](./SRS.md). Principal
non-functional controls include local image processing, server-only AI credentials, bounded API
requests, runtime schema validation, safe errors, responsive/accessible controls, and explicit
fitness-safety limitations.

## 9. System architecture and UML

The architecture uses Presentation, Application Logic, Computer Vision, Exercise Intelligence, AI
Integration, Data Persistence, and API Proxy layers. See
[architecture.md](./architecture.md), the exportable [system architecture diagram](./diagrams/system-architecture.mmd),
and [use-case diagram](./diagrams/use-cases.puml).

## 10. Technology selection

React/Vite and JavaScript provide the SPA; Tailwind CSS 3.4 establishes warm ivory, navy, and bronze
design tokens; React Router, Lucide, and Recharts support navigation, icons, and data charts.
MediaPipe Tasks Vision, MediaDevices, and Canvas support local pose inference and visualization.
Node.js/Express form the Gemini proxy; Zod validates shared request/response/storage contracts; localStorage satisfies the
academic persistence requirement. npm workspaces separate web, API, and shared contracts. ESLint,
Prettier, Vitest, and Supertest support maintainability and automated verification.

## 11. Implementation

The repository is split into `apps/web`, `apps/api`, and `packages/contracts`. The web app includes
lazy-loaded routes, local camera/pose code, pure exercise algorithms, storage, and charts. The API
provides a health route and `POST /api/v1/plans`; planner requests are size-limited, rate-limited,
validated, and passed to a configurable Gemini model. Invalid model output is rejected. Missing AI
configuration produces a safe 503 rather than sample data.

## 12. Computer-vision methodology

The UI asks permission before acquiring a MediaStream. MediaPipe Pose Landmarker runs in VIDEO mode
with GPU initialization and CPU fallback. A canvas overlay draws visible connections and landmarks.
The application stops media tracks and closes the landmarker when stopped or unmounted. Required
landmark visibility is checked before angle or exercise calculations. WASM and the Lite model are
downloaded from public sources when the workout route is opened; frames themselves remain local.

## 13. Exercise repetition algorithms

The reusable geometry helper calculates the angle between vectors BA and BC, guards invalid and
zero-length inputs, clamps floating-point cosine, and returns degrees. The stateful exercise
detectors require an observed start position, transition through movement phases, count only
completed cycles, and reset on missing/low-visibility landmarks.

| Exercise     | Signals and initial thresholds                                                                                                          |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Squat        | Knee angle: stand ≥160°, descent ≤145°, bottom ≤105°, ascending after ≥118°, rep completes on return ≥160°.                             |
| Push-up      | Elbow angle: top ≥150°, descent ≤135°, bottom ≤95°, ascending after ≥112°, rep completes on return ≥150°; body-line warning below 145°. |
| Jumping jack | Arm extension ≥140°; open feet/hip-width ratio ≥1.5; closed ratio ≤1.3; count after a detected open position returns to closed.         |

These are configurable code-level starter heuristics. They are not calibrated for every body,
exercise style, camera position, or clinical use.

## 14. Posture and voice feedback methodology

Visual feedback is generated only by implemented posture/visibility rules. Push-ups check body-line
alignment; squats check depth and a selected trunk angle; jumping jacks evaluate arm extension and
stance width. The Web Speech API speaks only corrective/warning cues while the workout is active and
voice coaching is enabled; persistent cues repeat no more often than every five seconds. Feedback is
general exercise guidance, not diagnosis.

## 15. Gemini AI integration

The frontend sends only goal, experience, training days, session length, exercise preferences,
equipment, and optional short text. Express validates request fields, applies a 50 KB JSON-body limit
and six requests per 15 minutes per process, and requires `GEMINI_API_KEY` plus `GEMINI_MODEL`. The
API key stays server-side. Gemini's free tier is subject to quota and availability limits; Google may
use free-tier submitted content to improve its products, so the application advises users not to
submit sensitive information. The model ID is configurable rather than treated as permanently
supported. The service requests JSON output, parses it, validates seven ordered days and exercise
fields, checks the plan against requested
training days/duration, and returns safe errors. No webcam frame, body image, or raw landmark payload
is included.

## 16. Data persistence

The `fitform.app-data` localStorage envelope has schema version 1 and stores compact workout records,
saved validated plans, and settings. Invalid data is not silently removed; the app displays a warning.
Storage write failures are surfaced, and in-memory changes are identified as temporary. Data remains
readable and device-local; it is not encrypted or synchronized.

## 17. Testing and results

Automated tests cover geometry, all three state machines, incomplete/duplicate movements, visibility
loss, camera error guidance, voice policy, local storage validation, analytics, API input validation,
missing Gemini configuration, malformed JSON, invalid plan structure, admin session login/logout,
invalid credentials, unauthorized planner access, and untrusted-origin rejection. The latest
automated run reported **41 tests passing across 7 test files** using `npm run test`. ESLint, the
production build, and targeted Prettier checks also pass. Physical camera and live Gemini behavior
still require manual verification.

These are deterministic unit/API tests, not evidence of physical camera accuracy, accessible speech
playback on every browser, or live Gemini availability. See [TEST_CASES.md](./TEST_CASES.md) for the
pending manual acceptance checks.

## 18. Limitations

- The heuristic thresholds require usability studies and camera-view-specific calibration.
- Low visibility, occlusion, lighting, clothing, camera perspective, and device performance affect
  counts and feedback.
- MediaPipe assets require a network connection on first load; frames remain local.
- localStorage is per-browser, quota-limited, not encrypted, and not synchronized.
- Rate limiting uses in-process memory and is not sufficient for a horizontally scaled public service.
- The single admin session uses Express's in-memory store and is for a single-instance prototype;
  sessions are lost on API restart and a shared production session store is required before scaling.
- Live Gemini behavior depends on an API key, account/region availability, free-tier limits, and a
  currently supported model. Free-tier prompts may be used by Google to improve its products.
- No formal user study or medical/fitness validation has been conducted.

## 19. Future enhancements

Calibrate thresholds against consented, diverse camera-view recordings; evaluate false-positive and
false-negative counts with documented methodology; add accessible data export/import; consider
bundling model assets for offline use; add cross-device storage only if the product scope changes; and
move rate limiting to shared infrastructure before multi-instance public deployment.

## 20. Conclusion

FitForm demonstrates a modular browser-first path from local pose landmarks to deterministic
repetition feedback and locally stored analytics, alongside a separately validated AI-planning proxy.
The privacy boundary is explicit and the implementation is covered by controlled automated tests.
The next evidence step is physical webcam/browser validation and a live, properly configured Gemini
request—not an accuracy or medical claim.

## 21. References

1. Google AI Edge, “Pose Landmarker for Web,” MediaPipe documentation,
   <https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js>.
2. V. Bazarevsky et al., “BlazePose: On-device Real-time Body Pose tracking,” arXiv:2006.10204,
   2020, <https://arxiv.org/abs/2006.10204>.
3. MDN Web Docs, “MediaDevices: getUserMedia()”,
   <https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia>.
4. Google AI for Developers, “Gemini API” documentation,
   <https://ai.google.dev/gemini-api/docs>.
5. WHATWG, “Web Storage,” HTML Living Standard,
   <https://html.spec.whatwg.org/multipage/webstorage.html>.
