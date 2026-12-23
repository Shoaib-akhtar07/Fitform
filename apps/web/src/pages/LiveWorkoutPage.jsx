import { ArrowLeft, Pause, Play, Save, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeading from "../components/ui/PageHeading.jsx";
import { useAppData } from "../contexts/AppDataContext.jsx";
import PoseCamera from "../features/camera/PoseCamera.jsx";
import { useCameraPose } from "../features/camera/useCameraPose.js";
import { createExerciseDetector, getExercise } from "../features/exercise/exerciseEngine.js";
import { FEEDBACK, makeFeedback } from "../features/exercise/feedback.js";
import { useVoiceFeedback } from "../features/posture/useVoiceFeedback.js";
import { formatDuration } from "../utils/format.js";

function averageVisibility(landmarks) {
  const visible = landmarks?.filter((landmark) => Number.isFinite(landmark.visibility)) ?? [];
  if (!visible.length) {
    return null;
  }

  return Math.round(
    (visible.reduce((sum, landmark) => sum + landmark.visibility, 0) / visible.length) * 100,
  );
}

export default function LiveWorkoutPage() {
  const { exerciseId } = useParams();
  const navigate = useNavigate();
  const exercise = getExercise(exerciseId);
  const detector = useMemo(
    () => (exercise ? createExerciseDetector(exercise.id) : null),
    [exercise],
  );
  const { data, addWorkout, updateSettings } = useAppData();
  const [sessionStatus, setSessionStatus] = useState("setup");
  const [persistenceStatus, setPersistenceStatus] = useState("saved");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [exerciseResult, setExerciseResult] = useState(null);
  const startedAtRef = useRef(null);
  const segmentStartedAtRef = useRef(null);
  const elapsedBeforeSegmentRef = useRef(0);
  const feedbackSummaryRef = useRef([]);
  const sessionStatusRef = useRef("setup");
  const changeSessionStatus = useCallback((nextStatus) => {
    sessionStatusRef.current = nextStatus;
    setSessionStatus(nextStatus);
  }, []);
  const handlePoseLandmarks = useCallback(
    (landmarks) => {
      if (!detector || sessionStatusRef.current !== "active") {
        return;
      }

      const result = detector.update(landmarks);
      setExerciseResult(result);
      if (result.feedback.code !== "POSITIONING") {
        feedbackSummaryRef.current = [
          result.feedback.message,
          ...feedbackSummaryRef.current.filter((message) => message !== result.feedback.message),
        ].slice(0, 6);
      }
    },
    [detector],
  );
  const {
    attachVideo: onVideoElement,
    attachCanvas: onCanvasElement,
    status: cameraStatus,
    detectionStatus,
    landmarks,
    error: cameraError,
    start: startCamera,
    stop: stopCamera,
  } = useCameraPose(handlePoseLandmarks);
  const voiceEnabled = data.settings.voiceFeedbackEnabled;
  const feedback = exerciseResult?.feedback ?? makeFeedback(FEEDBACK.POSITION);
  const { supported: voiceSupported } = useVoiceFeedback(
    feedback,
    voiceEnabled && sessionStatus === "active",
  );

  useEffect(() => {
    if (sessionStatus !== "active") {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (segmentStartedAtRef.current !== null) {
        setElapsedSeconds(
          elapsedBeforeSegmentRef.current +
            Math.floor((Date.now() - segmentStartedAtRef.current) / 1000),
        );
      }
    }, 250);
    return () => window.clearInterval(intervalId);
  }, [sessionStatus]);

  const beginWorkout = useCallback(() => {
    if (cameraStatus !== "ready" || !exercise) {
      return;
    }

    const now = Date.now();
    startedAtRef.current = new Date(now).toISOString();
    segmentStartedAtRef.current = now;
    elapsedBeforeSegmentRef.current = 0;
    feedbackSummaryRef.current = [];
    setElapsedSeconds(0);
    setExerciseResult(null);
    detector?.resetMovement();
    changeSessionStatus("active");
  }, [cameraStatus, changeSessionStatus, detector, exercise]);

  const pauseWorkout = useCallback(() => {
    if (segmentStartedAtRef.current !== null) {
      elapsedBeforeSegmentRef.current += Math.floor(
        (Date.now() - segmentStartedAtRef.current) / 1000,
      );
      segmentStartedAtRef.current = null;
      setElapsedSeconds(elapsedBeforeSegmentRef.current);
    }
    changeSessionStatus("paused");
  }, [changeSessionStatus]);

  const resumeWorkout = useCallback(() => {
    segmentStartedAtRef.current = Date.now();
    changeSessionStatus("active");
  }, [changeSessionStatus]);

  const finishWorkout = useCallback(() => {
    if (!startedAtRef.current || !exercise) {
      return;
    }

    let durationSeconds = elapsedBeforeSegmentRef.current;
    if (segmentStartedAtRef.current !== null) {
      durationSeconds += Math.floor((Date.now() - segmentStartedAtRef.current) / 1000);
    }

    const record = {
      id: crypto.randomUUID(),
      exerciseType: exercise.id,
      repetitions: detector?.repetitions ?? 0,
      durationSeconds,
      startedAt: startedAtRef.current,
      completedAt: new Date().toISOString(),
      feedbackSummary: feedbackSummaryRef.current,
      sessionStatus: "completed",
    };

    setPersistenceStatus(addWorkout(record) ? "saved" : "temporary");
    segmentStartedAtRef.current = null;
    setElapsedSeconds(durationSeconds);
    changeSessionStatus("complete");
    stopCamera();
  }, [addWorkout, changeSessionStatus, detector, exercise, stopCamera]);

  if (!exercise) {
    return (
      <section>
        <PageHeading
          title="Exercise not found"
          description="Choose one of the supported exercises to begin."
        />
        <Link className="button button-secondary" to="/workout">
          <ArrowLeft aria-hidden="true" size={16} /> Choose an exercise
        </Link>
      </section>
    );
  }

  const repetitions = exerciseResult?.repetitions ?? detector?.repetitions ?? 0;
  const visibility = averageVisibility(landmarks);

  return (
    <div>
      <PageHeading
        description="Use a stable camera angle and keep the required joints visible. Detection is performed on this device."
        eyebrow="Live workout"
        title={exercise.name}
        action={
          sessionStatus === "setup" ? (
            <Link className="button button-secondary" to="/workout">
              <ArrowLeft aria-hidden="true" size={16} /> Change exercise
            </Link>
          ) : null
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <div className="card space-y-6">
          <PoseCamera
            detectionStatus={detectionStatus}
            error={cameraError}
            exercise={exercise}
            onCanvasElement={onCanvasElement}
            onVideoElement={onVideoElement}
            start={startCamera}
            status={cameraStatus}
            stop={stopCamera}
          />
          {cameraStatus === "ready" && sessionStatus === "setup" && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent/20 bg-accent/5 p-4">
              <p className="text-sm text-muted">
                Begin only when you're positioned safely and the full movement is visible.
              </p>
              <button className="button button-primary" onClick={beginWorkout} type="button">
                <Play aria-hidden="true" size={16} /> Begin workout
              </button>
            </div>
          )}
          {sessionStatus === "active" && (
            <div className="flex flex-wrap gap-3">
              <button className="button button-secondary" onClick={pauseWorkout} type="button">
                <Pause aria-hidden="true" size={16} /> Pause
              </button>
              <button className="button button-danger" onClick={finishWorkout} type="button">
                <Save aria-hidden="true" size={16} /> End and save
              </button>
            </div>
          )}
          {sessionStatus === "paused" && (
            <div className="flex flex-wrap gap-3">
              <button className="button button-primary" onClick={resumeWorkout} type="button">
                <Play aria-hidden="true" size={16} /> Resume
              </button>
              <button className="button button-danger" onClick={finishWorkout} type="button">
                <Save aria-hidden="true" size={16} /> End and save
              </button>
            </div>
          )}
          {sessionStatus === "complete" && (
            <div className="rounded-xl border border-accent/30 bg-accent/10 p-4" role="status">
              <p className="font-semibold text-accent">
                {persistenceStatus === "saved"
                  ? "Workout saved on this device."
                  : "Workout is available for this tab but could not be saved to browser storage."}
              </p>
              <p className="mt-1 text-sm text-muted">
                {repetitions} repetitions · {formatDuration(elapsedSeconds)}
              </p>
              <button
                className="button button-secondary mt-4"
                onClick={() => navigate("/workout")}
                type="button"
              >
                Choose another exercise
              </button>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <section aria-label="Workout progress" className="card">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Session</h2>
              <span className="rounded-full bg-surface-raised px-3 py-1 text-xs capitalize text-muted">
                {sessionStatus === "setup" ? cameraStatus : sessionStatus}
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-surface-raised p-4">
                <p className="text-xs text-muted">Repetitions</p>
                <p aria-live="polite" className="mt-2 text-4xl font-semibold tabular-nums">
                  {repetitions}
                </p>
              </div>
              <div className="rounded-xl bg-surface-raised p-4">
                <p className="text-xs text-muted">Duration</p>
                <p aria-live="off" className="mt-3 text-xl font-semibold tabular-nums">
                  {formatDuration(elapsedSeconds)}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between gap-3 text-sm">
              <span className="text-muted">Movement phase</span>
              <span className="rounded-md border border-border px-2 py-1">
                {exerciseResult?.phase ?? "READY"}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span className="text-muted">Landmark visibility</span>
              <span>{visibility === null ? "—" : `${visibility}%`}</span>
            </div>
          </section>

          <section aria-labelledby="feedback-title" className="card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold" id="feedback-title">
                Form feedback
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs ${
                  feedback.level === "good"
                    ? "bg-accent/10 text-accent"
                    : feedback.level === "warning"
                      ? "bg-warning/10 text-warning"
                      : "bg-danger/10 text-danger"
                }`}
              >
                {feedback.level === "good"
                  ? "Good form"
                  : feedback.level === "warning"
                    ? "Check form"
                    : "Position"}
              </span>
            </div>
            <p aria-live="polite" className="mt-4 text-sm leading-6 text-muted">
              {sessionStatus === "setup" && cameraStatus !== "ready"
                ? "Start the camera and move into the frame to begin."
                : feedback.message}
            </p>
            <div className="mt-5 border-t border-border pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm">
                  {voiceEnabled ? (
                    <Volume2 aria-hidden="true" size={16} />
                  ) : (
                    <VolumeX aria-hidden="true" size={16} />
                  )}
                  <span>Live voice coaching</span>
                </div>
                <button
                  aria-pressed={voiceEnabled}
                  className="button button-secondary min-h-9 px-3 py-1.5 text-xs"
                  onClick={() =>
                    updateSettings({ ...data.settings, voiceFeedbackEnabled: !voiceEnabled })
                  }
                  type="button"
                >
                  {voiceEnabled ? "Mute" : "Unmute"}
                </button>
              </div>
              {!voiceSupported && (
                <p className="mt-2 text-xs text-muted">
                  Speech feedback is not supported in this browser.
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>

      <p className="mt-6 text-xs leading-5 text-muted">
        Exercise guidance is informational and is not a medical assessment. Stop if you experience
        pain, dizziness, or discomfort.
      </p>
    </div>
  );
}
