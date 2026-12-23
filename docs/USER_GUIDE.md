# FitForm user guide

## Start the application

Install Node.js 22.12+ and npm 10+, then follow the PowerShell commands in the repository README.
Open the frontend at `http://localhost:5173`. The application remains useful without a Gemini key;
the AI planner reports an unavailable configuration until the API's server-only settings are supplied.

## Start and end a workout

1. Open **Workouts** and choose Squats, Push-ups, or Jumping Jacks.
2. Read the camera-positioning instruction and safety notice.
3. Choose **Start Camera** and allow browser permission. Camera access works on localhost or HTTPS.
4. Wait for the local pose model to load. Keep the exercise's required joints inside the frame.
5. Choose **Begin workout**, then use Pause/Resume or End and save.
6. Review saved summaries in History and data-derived charts in Analytics.

If permission is denied, use browser site settings to grant access and retry. If no camera is found,
connect one and reload. Poor lighting, an obstructed body, camera angle, clothing, or limited hardware
can reduce detection quality. Missing landmarks pause the counter; they do not prove a repetition.

## Generate a weekly plan

Open **AI planner**, choose a goal, experience level, training days, session length, exercise
preferences, and optional equipment. Optional free text should not include identifying or sensitive
medical information. Generate, review, and explicitly save the returned plan. Plan generation requires
a Gemini API key in `apps/api/.env`; provider output is schema-checked before display. A free-tier key
can be created in Google AI Studio. Free-tier quotas apply, and Google may use submitted content to
improve its products, so submit only non-sensitive preferences.

## Data, safety, and privacy

Workout summaries, settings, and saved plans live in this browser's localStorage. They are not
encrypted, synchronized, or backed up. Use Settings to clear workout history; browser data clearing
also removes all FitForm data.

Webcam frames are processed locally by MediaPipe and are never sent to Gemini. The planner sends only
the submitted preference fields to the Express proxy. FitForm provides general exercise guidance,
not medical advice or a diagnosis. Stop if you feel pain, dizziness, or discomfort.
