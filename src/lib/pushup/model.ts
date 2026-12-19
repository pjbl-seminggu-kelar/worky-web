import type { InferenceSession } from "onnxruntime-web";

export const MODEL_VERSION = "ann_multifeature_v2";

export type RepFeaturesV2 = {
  minElbowAngle: number;
  maxElbowAngle: number;
  elbowRom: number;
  deltaTorsoAngle: number;
};

export type Prediction = {
  probability: number;
  valid: boolean;
  features: RepFeaturesV2;
};

export type DepthModel = {
  predict: (features: RepFeaturesV2) => Promise<Prediction>;
  close: () => Promise<void>;
};

const EXPECTED_FEATURES = [
  "min_elbow_angle",
  "max_elbow_angle",
  "elbow_rom",
  "delta_torso_angle",
] as const;

export async function loadDepthModel(): Promise<DepthModel> {
  const [ort, response, contractResponse] = await Promise.all([
    import("onnxruntime-web/wasm"),
    fetch("/vision/models/ann_multifeature_v2.onnx"),
    fetch("/vision/models/inference_contract_v2.json"),
  ]);
  if (!response.ok || !contractResponse.ok)
    throw new Error("Model push-up gagal dimuat. Coba lagi.");
  const contract = await contractResponse.json();
  if (
    contract.version !== "v2" ||
    contract.input?.name !== "rep_features" ||
    JSON.stringify(contract.input?.features) !== JSON.stringify(EXPECTED_FEATURES) ||
    contract.output?.threshold !== 0.5 ||
    contract.input?.scaler_included_in_model !== true
  )
    throw new Error("Kontrak model tidak cocok.");
  const bytes = await response.arrayBuffer();
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  if (hash !== contract.models?.ann?.sha256) throw new Error("File model tidak sesuai kontrak.");
  // Keep the bundled JS loader; Vite must not import executable JS from public/.
  ort.env.wasm.wasmPaths = { wasm: "/vision/ort/ort-wasm-simd-threaded.wasm" };
  ort.env.wasm.numThreads = 1;
  const session: InferenceSession = await ort.InferenceSession.create(bytes, {
    executionProviders: ["wasm"],
  });

  async function predict(features: RepFeaturesV2): Promise<Prediction> {
    const vals = [
      features.minElbowAngle,
      features.maxElbowAngle,
      features.elbowRom,
      features.deltaTorsoAngle,
    ];
    if (
      !vals.every(Number.isFinite) ||
      features.minElbowAngle < 0 ||
      features.minElbowAngle > 180 ||
      features.maxElbowAngle < 0 ||
      features.maxElbowAngle > 180
    )
      throw new Error("Fitur repetisi tidak valid.");

    const tensor = new ort.Tensor("float32", Float32Array.from(vals), [1, 4]);
    let outputs: InferenceSession.ReturnType | undefined;
    try {
      outputs = await session.run({ rep_features: tensor }, ["prob_kurang_turun"]);
      const output = outputs["prob_kurang_turun"];
      const probability = Number(output?.data[0]);
      if (
        output?.type !== "float32" ||
        output.dims[0] !== 1 ||
        output.dims[1] !== 1 ||
        !Number.isFinite(probability) ||
        probability < 0 ||
        probability > 1
      )
        throw new Error("Hasil model tidak valid.");
      return { probability, valid: probability < contract.output.threshold, features };
    } finally {
      tensor.dispose();
      if (outputs) Object.values(outputs).forEach((value) => value.dispose());
    }
  }

  return { predict, close: () => session.release() };
}
