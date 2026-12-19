import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import * as ort from "onnxruntime-web/wasm";

ort.env.wasm.numThreads = 1;
const root = new URL("../public/vision/models/", import.meta.url);
const contract = JSON.parse(fs.readFileSync(new URL("inference_contract_v2.json", root)));
const fixture = JSON.parse(fs.readFileSync(new URL("browser_parity_fixtures_v2.json", root)));

assert.equal(contract.version, "v2");
assert.deepEqual(contract.input?.features, [
  "min_elbow_angle",
  "max_elbow_angle",
  "elbow_rom",
  "delta_torso_angle",
]);

const bytes = fs.readFileSync(new URL(contract.models.ann.filename, root));
assert.equal(
  crypto.createHash("sha256").update(bytes).digest("hex"),
  contract.models.ann.sha256,
);

const session = await ort.InferenceSession.create(bytes, { executionProviders: ["wasm"] });
try {
  const flatInputs = fixture.inputs.flat();
  const input = new ort.Tensor("float32", Float32Array.from(flatInputs), [
    fixture.inputs.length,
    4,
  ]);
  const outputs = await session.run({ [fixture.input_name]: input });
  try {
    const actual = Array.from(outputs[fixture.output_name].data);
    const error = Math.max(
      ...actual.map((value, index) => Math.abs(value - fixture.expected.ann[index])),
    );
    assert.ok(actual.every((value) => Number.isFinite(value) && value >= 0 && value <= 1));
    assert.ok(error <= fixture.tolerance);
    console.log(
      `ann_multifeature_v2: ${fixture.inputs.length}/${fixture.inputs.length} fixture outputs matched; max error ${error}`,
    );
  } finally {
    input.dispose();
    Object.values(outputs).forEach((output) => output.dispose());
  }
} finally {
  await session.release();
}
