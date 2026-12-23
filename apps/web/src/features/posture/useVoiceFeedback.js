import { useEffect, useRef, useState } from "react";

const SPEECH_COOLDOWN_MS = 5000;

export function canSpeakFeedback(feedback, enabled, supported, previous, now = Date.now()) {
  if (
    !enabled ||
    !supported ||
    !feedback?.code ||
    !feedback.message ||
    !["correction", "warning"].includes(feedback.level)
  ) {
    return false;
  }

  return now - previous.at >= SPEECH_COOLDOWN_MS;
}

export function useVoiceFeedback(feedback, enabled) {
  const lastSpokenRef = useRef({ at: 0 });
  const feedbackCode = feedback?.code;
  const feedbackMessage = feedback?.message;
  const feedbackLevel = feedback?.level;
  const [supported] = useState(
    () =>
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      "SpeechSynthesisUtterance" in window,
  );

  useEffect(() => {
    if (!supported || !enabled) {
      if (supported) {
        window.speechSynthesis.cancel();
      }
      return undefined;
    }

    if (!feedbackCode || !feedbackMessage || !["correction", "warning"].includes(feedbackLevel)) {
      return undefined;
    }

    const speakCorrection = () => {
      const now = Date.now();
      if (
        !canSpeakFeedback(
          { code: feedbackCode, message: feedbackMessage, level: feedbackLevel },
          enabled,
          supported,
          lastSpokenRef.current,
          now,
        )
      ) {
        return;
      }

      const utterance = new SpeechSynthesisUtterance(feedbackMessage);
      utterance.rate = 1;
      utterance.pitch = 1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
      lastSpokenRef.current = { at: now };
    };

    speakCorrection();
    const intervalId = window.setInterval(speakCorrection, SPEECH_COOLDOWN_MS);
    return () => {
      window.clearInterval(intervalId);
      window.speechSynthesis.cancel();
    };
  }, [enabled, feedbackCode, feedbackLevel, feedbackMessage, supported]);

  return { supported };
}
