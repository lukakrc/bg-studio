import {
  registerToolcraftRendererPipeline,
  type ToolcraftRendererPipelinePassContract,
} from "@/toolcraft/runtime";

import { effectTargets } from "./effect-presets";

import { ditherTargets, sourceTarget } from "./dither-settings";

const pixelInputs = [
  "source.resource", "source.transform", "grid.width", "grid.height",
  ...Object.values(ditherTargets), ...Object.values(effectTargets),
] as const;

export const rendererPipelineRegistration = registerToolcraftRendererPipeline<{
  dither: ToolcraftRendererPipelinePassContract<HTMLCanvasElement>;
}>()({
  runtimeId: "dither-studio-raster",
  passes: [
    {
      id: "dither",
      inputs: pixelInputs,
      invalidatedBy: pixelInputs,
      cacheKey: pixelInputs,
      kind: "pixel-transform",
      runsOn: "main",
      output: "preview",
      quality: "full",
      cost: { relationship: "linear", frequency: "interaction", dimensions: ["grid-cells"] },
      lifecycle: { cache: "memoized", resourceScope: "renderer" },
    },
  ],
  interactionInvalidation: [
    { interaction: "initial-render", invalidates: ["dither"], targets: [sourceTarget] },
    { interaction: "media-import", invalidates: ["dither"], targets: [sourceTarget] },
    {
      interaction: "control-change",
      invalidates: ["dither"],
      targets: [effectTargets.preset, ditherTargets.algorithm, ditherTargets.shadow, ditherTargets.highlight],
    },
    {
      interaction: "control-drag",
      invalidates: ["dither"],
      targets: [effectTargets.strength, effectTargets.texture, ditherTargets.pixelSize, ditherTargets.contrast, "canvas.size.width", "canvas.size.height"],
    },
    { interaction: "viewport-drag", invalidates: [], mustNotInvalidate: ["dither"], targets: ["canvas.offset"] },
    { interaction: "viewport-zoom", invalidates: [], mustNotInvalidate: ["dither"], targets: ["canvas.zoom"] },
  ],
});
