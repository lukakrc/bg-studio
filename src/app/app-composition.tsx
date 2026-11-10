import type { ToolcraftAppComposition } from "@/toolcraft/runtime/react";

import { appSchema } from "./app-schema";
import { getDitherBounds, prepareDitherFrame, selectDitherSource } from "./dither-frame";
import { rendererPipelineRegistration } from "./dither-pipeline";
import { DitherPreview } from "./dither-preview";

export const appComposition: ToolcraftAppComposition = {
  schema: appSchema,
  canvasContent: <DitherPreview />,
  renderDefaultCanvasMedia: false,
  sceneBoundsProvider: ({ state }) => getDitherBounds(state),
  rendererPipelineRegistration,
  exportRenderer: {
    baseFileName: "dither-studio",
    async renderFrame({ context, frame, rendererPipeline, state }) {
      const source = selectDitherSource(state);
      if (!source) throw new Error("Add an image before exporting.");
      const draw = await prepareDitherFrame(frame, source, state.values, rendererPipeline);
      draw(context);
    },
  },
};
