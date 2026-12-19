export const PREP_COUNTDOWN_SECONDS = 4;
export const PREP_STABLE_MS = 600;
export const AUTO_CALIBRATION_RETRY_MS = 800;

export type PrepPhase = "idle" | "countdown" | "checking";

export type ReadinessChecklist = {
  calibrated: boolean;
  elbowReady: boolean;
  torsoReady: boolean;
  allReady: boolean;
  hint: string;
};

export function evaluateReadiness(input: {
  calibrated: boolean;
  calibrationPhase: "calibrating" | "locked" | "failed" | null;
  calibrationReason?: string | undefined;
  angle: number | null;
  torsoAngle: number | null;
}): ReadinessChecklist {
  const elbowReady = input.calibrated && input.angle !== null;
  const torsoReady = input.calibrated && input.torsoAngle !== null;
  const allReady = elbowReady && torsoReady;

  let hint = "Hadapkan satu sisi tubuh ke kamera.";
  if (input.calibrationPhase === "calibrating") {
    hint = "Kalibrasi… tahan posisi menyamping sebentar.";
  } else if (input.calibrationPhase === "failed") {
    hint = input.calibrationReason || "Posisikan tubuh menyamping agar satu lengan terlihat jelas.";
  } else if (!input.calibrated) {
    hint = "Hadapkan satu sisi tubuh ke kamera.";
  } else if (!elbowReady) {
    hint = "Mundur sedikit agar bahu, siku, dan pergelangan masuk kamera.";
  } else if (!torsoReady) {
    hint = "Pastikan bahu sampai pinggul masuk frame kamera.";
  } else {
    hint = "Posisi siap! Tahan sebentar untuk mulai…";
  }

  return {
    calibrated: input.calibrated,
    elbowReady,
    torsoReady,
    allReady,
    hint,
  };
}
