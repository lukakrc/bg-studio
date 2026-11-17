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
    fidelityRisks: ["Preview and export share a bounded raster treatment; fine textures use the same deterministic grid."],
    performanceRisks: ["Diffusion, refraction, sliding-window blur and color mapping scale with bounded grid area."],
    whyNotAlternativeStrategies: [
      "Error diffusion and combined material treatments use bounded CPU pixel grids with linear blur.",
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
