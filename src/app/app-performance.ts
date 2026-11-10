import {
  defineToolcraftPerformance,
} from "@/toolcraft/runtime";

import { rendererPipelineRegistration } from "./dither-pipeline";
import { defaults, ditherTargets, maxGridEdge } from "./dither-settings";

export const appPerformance = defineToolcraftPerformance({
  rendererStrategy: "canvas-2d",
  rendererTechnique: {
    rendererStrategy: "canvas-2d",
    sourceRepresentation: "image-media",
    productRepresentation: "pixel",
    previewRenderer: "canvas-2d",
    exportRenderer: "canvas-2d",
    fidelityRisks: ["Preview and export use the same nearest-neighbor dither grid."],
    performanceRisks: ["Sequential diffusion cost grows with the sampled grid area."],
    whyNotAlternativeStrategies: [
      "Sequential error diffusion works directly on a bounded CPU pixel grid.",
      "A DOM or vector node per cell would multiply layout and paint work.",
    ],
  },
  rendererPipeline: rendererPipelineRegistration,
  usesCustomRenderer: true,
  scenarios: [],
  workloadEnvelope: {
    dimensions: [
      {
        id: "pixel-size",
        source: { kind: "schema-target", target: ditherTargets.pixelSize, workloadBoundary: "minimum" },
        unit: "px",
        mapping: "direct",
        defaultValue: defaults.pixelSize,
        interactiveMax: 2,
      },
      {
        id: "grid-cells",
        source: { kind: "derived", inputs: ["pixel-size"] },
        unit: "cells",
        mapping: "custom",
        customMappingReason: "Fitted image area divided by squared cell size and bounded on each edge.",
        defaultValue: 480 * 270,
        interactiveMax: maxGridEdge ** 2,
      },
    ],
  },
});
