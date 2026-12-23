import { useCallback, useEffect, useRef, useState } from "react";
import { PoseLandmarker } from "@mediapipe/tasks-vision";
import { createPoseLandmarker, drawPoseLandmarks } from "../../services/camera/poseLandmarker.js";

export function cameraErrorMessage(error) {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
    return "Camera permission was denied. Allow camera access in your browser settings, then try again.";
  }
  if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
    return "No webcam was found. Connect a camera and try again.";
  }
  if (error?.name === "NotReadableError" || error?.name === "TrackStartError") {
    return "The webcam is busy or unavailable. Close other camera apps and try again.";
  }

  return "The camera or pose detector could not start. Check your browser and try again.";
}

export function useCameraPose(onPoseLandmarks) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const frameRef = useRef(null);
  const lastVideoTimeRef = useRef(-1);
  const activeRef = useRef(false);
  const mountedRef = useRef(true);
  const onPoseLandmarksRef = useRef(onPoseLandmarks);
  const [status, setStatus] = useState("idle");
  const [detectionStatus, setDetectionStatus] = useState("waiting");
  const [landmarks, setLandmarks] = useState(null);
  const [error, setError] = useState(null);

  const attachVideo = useCallback((element) => {
    videoRef.current = element;
  }, []);
  const attachCanvas = useCallback((element) => {
    canvasRef.current = element;
  }, []);

  useEffect(() => {
    onPoseLandmarksRef.current = onPoseLandmarks;
  }, [onPoseLandmarks]);

  const releaseResources = useCallback(() => {
    activeRef.current = false;
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }

    landmarkerRef.current?.close();
    landmarkerRef.current = null;
    lastVideoTimeRef.current = -1;
  }, []);

  const stop = useCallback(() => {
    releaseResources();
    setStatus("idle");
    setDetectionStatus("waiting");
    setLandmarks(null);
    setError(null);
    const canvas = canvasRef.current;
    if (canvas) {
      const context = canvas.getContext("2d");
      context?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [releaseResources]);

  const start = useCallback(async () => {
    if (status === "requesting" || status === "loading" || status === "ready") {
      return;
    }

    setError(null);
    activeRef.current = true;
    setStatus("requesting");
    setDetectionStatus("waiting");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new DOMException(
          "Camera access is not supported in this browser.",
          "NotSupportedError",
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      if (!mountedRef.current || !activeRef.current) {
        releaseResources();
        return;
      }
      setStatus("loading");

      const landmarker = await createPoseLandmarker();
      if (!mountedRef.current || !activeRef.current) {
        landmarker.close();
        releaseResources();
        return;
      }
      landmarkerRef.current = landmarker;
      const video = videoRef.current;
      if (!video) {
        throw new Error("The video preview is unavailable.");
      }

      video.srcObject = stream;
      await video.play();
      setStatus("ready");

      const processFrame = () => {
        if (!mountedRef.current || !activeRef.current) {
          return;
        }

        const currentVideo = videoRef.current;
        const currentLandmarker = landmarkerRef.current;
        if (
          currentVideo &&
          currentLandmarker &&
          currentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
          currentVideo.currentTime !== lastVideoTimeRef.current
        ) {
          try {
            lastVideoTimeRef.current = currentVideo.currentTime;
            const result = currentLandmarker.detectForVideo(currentVideo, performance.now());
            const detectedLandmarks = result.landmarks?.[0] ?? null;
            if (mountedRef.current) {
              setLandmarks(detectedLandmarks);
              setDetectionStatus(detectedLandmarks ? "detected" : "not-detected");
              onPoseLandmarksRef.current?.(detectedLandmarks);
            }

            const canvas = canvasRef.current;
            if (canvas) {
              const width = currentVideo.videoWidth;
              const height = currentVideo.videoHeight;
              if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
              }
              const context = canvas.getContext("2d");
              if (context) {
                drawPoseLandmarks(
                  context,
                  detectedLandmarks,
                  width,
                  height,
                  PoseLandmarker.POSE_CONNECTIONS,
                );
              }
            }
          } catch (poseError) {
            releaseResources();
            if (mountedRef.current) {
              setStatus("error");
              setDetectionStatus("waiting");
              setLandmarks(null);
              setError(cameraErrorMessage(poseError));
            }
            return;
          }
        }

        frameRef.current = requestAnimationFrame(processFrame);
      };

      frameRef.current = requestAnimationFrame(processFrame);
    } catch (cameraError) {
      releaseResources();
      if (!mountedRef.current) {
        return;
      }
      setStatus("error");
      setDetectionStatus("waiting");
      setLandmarks(null);
      setError(cameraErrorMessage(cameraError));
    }
  }, [releaseResources, status]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      releaseResources();
    };
  }, [releaseResources]);

  return {
    attachVideo,
    attachCanvas,
    status,
    detectionStatus,
    landmarks,
    error,
    start,
    stop,
  };
}
