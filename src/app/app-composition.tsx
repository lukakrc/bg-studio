import {
  getToolcraftImageExportSize,
  toolcraftImageExportResolutionTarget,
  validateToolcraftArtifactSize,
} from "@/toolcraft/runtime";
import {
  getToolcraftRuntimeBackgroundColor,
  isToolcraftRuntimeBackgroundEnabled,
} from "@/toolcraft/runtime/state/canvas-background-state";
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
    baseFileName: "bg-studio",
    async renderFrame({ context, frame, rendererPipeline, state }) {
      const source = selectDitherSource(state);
      if (!source) throw new Error("Add an image before exporting.");
      const draw = await prepareDitherFrame(frame, source, state.values, rendererPipeline);
      draw(context);
    },
  },
  async onPanelAction({ action, reportFeedback, reportProgress, rendererPipeline, state }) {
    if (action.role !== "copy-output") return;
    const source = selectDitherSource(state);
    if (!source) {
      reportFeedback({ code: "copy-no-image", message: "Add an image before copying." });
      return;
    }
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined" || typeof OffscreenCanvas === "undefined") {
      reportFeedback({ code: "copy-unavailable", message: "This browser cannot copy images to the clipboard." });
      return;
    }

    // Register the clipboard write during the click while the PNG renders asynchronously.
    const png = Promise.resolve().then(async () => {
      const frame = state.canvas.mode === "infinite"
        ? getDitherBounds(state)[0]
        : { x: 0, y: 0, ...state.canvas.size };
      if (!frame) throw new Error("The image has no visible bounds.");

      const size = getToolcraftImageExportSize({
        frame,
        resolution: String(state.values[toolcraftImageExportResolutionTarget] ?? "4k"),
        state,
      });
      const validation = validateToolcraftArtifactSize(size);
      if (!validation.ok) throw new Error(validation.message);

      reportProgress(0.1);
      const draw = await prepareDitherFrame(frame, source, state.values, rendererPipeline ?? null);
      const clipboardCanvas = new OffscreenCanvas(size.width, size.height);
      const context = clipboardCanvas.getContext("2d");
      if (!context) throw new Error("Could not render the clipboard image.");
      if (isToolcraftRuntimeBackgroundEnabled(state)) {
        context.fillStyle = getToolcraftRuntimeBackgroundColor(state) ?? "#000000";
        context.fillRect(0, 0, size.width, size.height);
      }
      context.scale(size.pixelRatio, size.pixelRatio);
      context.translate(-frame.x, -frame.y);
      draw(context);
      reportProgress(0.75);
      return clipboardCanvas.convertToBlob({ type: "image/png" });
    });

    try {
      await Promise.all([
        png,
        (async () => navigator.clipboard.write([new ClipboardItem({ "image/png": png })]))(),
      ]);
      reportProgress(1);
    } catch {
      reportFeedback({ code: "copy-failed", message: "Could not copy the image to the clipboard." });
    }
  },
};
