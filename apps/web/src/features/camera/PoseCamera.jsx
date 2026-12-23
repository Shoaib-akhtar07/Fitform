import { Camera, CameraOff } from "lucide-react";

const statusLabels = {
  idle: "Camera is off",
  requesting: "Waiting for camera permission",
  loading: "Loading local pose model",
  ready: "Camera is active",
  error: "Camera unavailable",
};

export default function PoseCamera({
  status,
  detectionStatus,
  error,
  start,
  stop,
  onVideoElement,
  onCanvasElement,
  exercise,
}) {
  const isBusy = status === "requesting" || status === "loading";

  return (
    <section aria-label="Webcam pose detection" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Camera and pose</h2>
          <p className="mt-1 text-sm text-muted">
            {exercise.instructions} Video is processed locally and is not uploaded.
          </p>
        </div>
        <span
          aria-live="polite"
          className={`rounded-full border px-3 py-1 text-xs ${
            status === "ready"
              ? "border-accent/40 text-accent"
              : status === "error"
                ? "border-danger/40 text-danger"
                : "border-border text-muted"
          }`}
        >
          {statusLabels[status]}
        </span>
      </div>

      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-black">
        <video
          aria-label="Mirrored webcam preview"
          autoPlay
          className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
          muted
          playsInline
          ref={onVideoElement}
        />
        <canvas
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover"
          ref={onCanvasElement}
        />
        {status !== "ready" && (
          <div className="absolute inset-0 grid place-items-center bg-canvas/70 px-6 text-center">
            <p className="max-w-sm text-sm text-muted">
              {error ??
                "Choose Start Camera to grant permission and initialize local pose detection."}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p aria-live="polite" className="text-sm text-muted">
          {detectionStatus === "detected"
            ? "Pose detected"
            : status === "ready"
              ? "No person detected. Move into the camera frame."
              : "Detection is waiting for the camera."}
        </p>
        {status === "ready" ? (
          <button className="button button-secondary" onClick={stop} type="button">
            <CameraOff aria-hidden="true" size={16} />
            Stop Camera
          </button>
        ) : (
          <button className="button button-primary" disabled={isBusy} onClick={start} type="button">
            <Camera aria-hidden="true" size={16} />
            {isBusy ? "Starting…" : "Start Camera"}
          </button>
        )}
      </div>
    </section>
  );
}
