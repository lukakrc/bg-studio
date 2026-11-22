import { describe, expect, it } from "vitest";

import { createToolcraftState, toolcraftReducer } from "@/toolcraft/runtime";

import { appSchema } from "./app-schema";
import { sourceTarget } from "./dither-settings";

describe("source-native canvas", () => {
  it("sets the canvas to the uploaded image dimensions", () => {
    const initial = createToolcraftState(appSchema);
    const size = { width: 310, height: 520, unit: "px" as const };
    const imported = toolcraftReducer(initial, {
      type: "media.import",
      replaceExisting: true,
      asset: {
        assetKind: "image",
        fileName: "portrait.svg",
        mimeType: "image/svg+xml",
        dataUrl: "data:image/svg+xml,<svg/>",
        position: { x: 0, y: 0 },
        size,
        sourceTarget,
      },
    });

    expect(imported.canvas.size).toEqual(size);
    expect(toolcraftReducer(imported, { type: "history.undo" }).canvas.size).toEqual(initial.canvas.size);
  });
});
