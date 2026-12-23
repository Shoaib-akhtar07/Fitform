# Software Requirements Specification — FitForm

**Version:** 1.0 · **Project:** A-18 · **Status:** Implemented prototype, external-device validation pending

## 1. Introduction and problem

FitForm is a browser application that helps a user practice three body-weight exercises with
camera-based movement tracking, repetition counts, posture cues, local workout records, analytics,
and optional AI weekly planning. Users need an accessible way to observe exercise movement without
uploading camera footage to a remote AI service.

## 2. Objectives and scope

The prototype shall run on a laptop browser, process pose locally, count complete squat, push-up, and
jumping-jack cycles from visible landmarks, provide visual and optional spoken correction cues, persist compact
workout summaries in localStorage, and request a structured weekly plan through a server-side Gemini
proxy. It does not provide diagnosis, clinical assessment, user accounts, cloud synchronization, or
guaranteed biomechanical accuracy.

## 3. User and operating assumptions

- The primary actor is an individual exercising in front of a laptop or external webcam.
- The browser supports `getUserMedia`, Canvas, JavaScript modules, and MediaPipe Tasks Vision.
- Camera access requires user permission and a secure context (localhost or HTTPS).
- The planner requires a Gemini API key configured in the server environment; free-tier quotas,
  account/region availability, and Google's data-improvement policy apply.
- Workout data is private to the browser profile/device and is not backed up or synchronized.

## 4. Functional requirements

| ID    | Requirement                                                                                                                                                                                     |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-01 | The application shall provide dashboard, exercise selection, live workout, history, analytics, planner, settings, and help pages.                                                               |
| FR-02 | The user shall explicitly start and stop webcam capture; the application shall explain permission and report denied/unavailable camera errors.                                                  |
| FR-03 | The browser shall run MediaPipe Pose Landmarker and display a skeleton overlay without uploading frames or body images.                                                                         |
| FR-04 | The exercise engine shall validate required landmark visibility and calculate joint angles safely.                                                                                              |
| FR-05 | The engine shall count complete squat, push-up, and jumping-jack movement cycles and reject incomplete/low-visibility cycles.                                                                   |
| FR-06 | The application shall show movement phase and exercise-specific posture guidance; optional spoken correction cues shall play during active workouts and repeat no more often than the cooldown. |
| FR-07 | The user shall start, pause, resume, and finish a workout; completed summaries shall be stored and deletable.                                                                                   |
| FR-08 | The application shall calculate dashboard and chart metrics from stored workout records only.                                                                                                   |
| FR-09 | The user shall enter plan preferences and request a seven-day plan through the Express API.                                                                                                     |
| FR-10 | The API shall validate planner input and structured Gemini output, enforce request limits, and keep the Gemini key server-side.                                                                 |
| FR-11 | The user shall save and remove generated plans in localStorage.                                                                                                                                 |
| FR-12 | The user shall control voice feedback and clear workout history with confirmation.                                                                                                              |

## 5. Non-functional requirements

- **Privacy:** webcam frames and body images never enter the AI request or localStorage.
- **Security:** validate untrusted data; cap JSON bodies; rate-limit planner requests; do not return
  credentials, raw provider errors, or stack traces.
- **Reliability:** handle denied camera access, missing landmarks, invalid provider output, and failed
  localStorage without a success-shaped fallback.
- **Usability:** provide responsive layouts, keyboard-accessible controls, visible focus, empty/loading/
  error states, and a safety/limitation notice.
- **Maintainability:** separate presentation, domain algorithms, vision integration, API, shared
  contracts, and persistence.
- **Performance:** lazy-load the camera/model and chart routes; maintain usable operation on a laptop.

## 6. Technology baseline

React, Vite, JavaScript, Tailwind CSS 3.4, React Router, Lucide React, Recharts, MediaPipe Tasks Vision,
MediaDevices, Canvas, Node.js, Express, Google Gemini, Zod, localStorage, npm workspaces, ESLint, Prettier, and
Vitest. See [architecture.md](./architecture.md) for selections and trade-offs.

## 7. Acceptance and exclusions

Automated acceptance covers geometry, movement transitions, visibility rejection, persistence
validation, analytics aggregation, API request validation, missing-key behavior, and malformed
provider output. Physical camera tracking, browser-specific speech playback, and a live Gemini account
must be validated manually; they are not claimed as part of the automated results.
