import type { Selection } from "./pose";
import type { HipGuidance } from "./guidance";

export type CameraStatus = {
  phase: "loading" | "ready" | "error";
  error: string;
  calibration: Selection | null;
  angle: number | null;
  torsoAngle: number | null;
  hip: HipGuidance;
  feedback: string;
};
export const initialCameraStatus = (): CameraStatus => ({
  phase: "loading",
  error: "",
  calibration: null,
  angle: null,
  torsoAngle: null,
  hip: { angle: null, offset: null, status: "unavailable" },
  feedback: "Menyiapkan kamera dan model…",
});
