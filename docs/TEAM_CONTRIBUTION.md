# FitForm team responsibility and integration plan

This is a proposed ownership matrix, not a record of completed individual contributions. Update it
with evidence (reviewed pull requests, test ownership, and meeting records) before academic submission.

| Member        | Role and module ownership                                | Integration contract                                                                                                              |
| ------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Shoaib Akhtar | Technical lead, architecture, repository and integration | Own shared contracts, cross-layer reviews, integration checklist, and release decisions.                                          |
| Member 2      | Exercise detection and repetition counting               | Own angle utilities and squat/push-up/jumping-jack detectors; publish phase, repetition, measurements, and feedback result shape. |
| Member 3      | Computer vision and posture/voice feedback               | Own camera/MediaPipe lifecycle, landmark output, skeleton rendering, posture rule calibration, and speech cooldown/accessibility. |
| Member 4      | Frontend and dashboard                                   | Own routed screen design, responsive layout, workout history UI, local-storage integration, and data-derived charts.              |
| Member 5      | Gemini AI integration, QA, documentation                 | Own preference/plan schemas and API proxy work with the lead, provider verification, contract tests, and academic documentation.  |

## Shared integration rules

- Landmarks are normalized 2D values with visibility; callers must handle low-confidence points.
- Detectors are stateful per workout and expose repetition count, phase, measurements, and structured
  feedback. They do not consume image frames or update UI directly.
- The camera service stops all media tracks when stopped or unmounted.
- The persistence contract is versioned and schema-validated; no frame, API key, or raw video is stored.
- Planner requests contain only validated preferences. Gemini credentials and model selection stay in
  the API environment.
- Cross-layer changes require the owning member and technical lead to review.
