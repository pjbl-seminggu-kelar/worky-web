import type { Side } from "./pose";

export const CALIBRATE_COUNTDOWN_SECONDS = 3;
export const START_COUNTDOWN_SECONDS = 3;
export const PREP_STABLE_MS = 600;
export const AUTO_CALIBRATION_RETRY_MS = 800;

export type PrepPhase =
  | "idle"
  | "calibrating-countdown"
  | "calibrating"
  | "start-countdown"
  | "checking";

export type ReadinessChecklist = {
  calibrated: boolean;
  elbowReady: boolean;
  torsoReady: boolean;
  allReady: boolean;
  hint: string;
};

export function evaluateReadiness(input: {
  calibrated: boolean;
  side?: Side | null | undefined;
  calibrationPhase: "calibrating" | "locked" | "failed" | null;
  calibrationReason?: string | undefined;
  angle: number | null;
  torsoAngle: number | null;
}): ReadinessChecklist {
  const elbowReady = input.calibrated && input.angle !== null;
  const torsoReady = input.calibrated && input.torsoAngle !== null;
  const allReady = elbowReady && torsoReady;
  const sideLabel = input.side === "left" ? "kiri" : input.side === "right" ? "kanan" : "";

  let hint = "Hadapkan satu sisi tubuh ke kamera.";
  if (input.calibrationPhase === "calibrating") {
    hint = "Kalibrasi sisi… tahan posisi menyamping sebentar.";
  } else if (input.calibrationPhase === "failed") {
    hint = input.calibrationReason || "Posisikan tubuh menyamping agar satu lengan terlihat jelas.";
  } else if (!input.calibrated) {
    hint = "Hadapkan satu sisi tubuh ke kamera.";
  } else if (!elbowReady) {
    hint = sideLabel
      ? `Lengan ${sideLabel} belum terlihat. Pastikan bahu, siku, dan pergelangan masuk kamera.`
      : "Mundur sedikit agar bahu, siku, dan pergelangan masuk kamera.";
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
