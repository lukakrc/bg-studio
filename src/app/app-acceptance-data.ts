import type {
  ToolcraftComponentAcceptance,
  ToolcraftControlSectionInventoryEntry,
  ToolcraftProductReadiness,
  ToolcraftTransferMode,
} from "./acceptance/types";
import { effectTargets } from "./effect-presets";
import { appSchema } from "./app-schema";
import { ditherTargets, sourceTarget } from "./dither-settings";

const workspacePersistenceSlices =
  appSchema.persistence.storage === "localStorage"
    ? appSchema.persistence.include
    : [];

export const appTransferMode: ToolcraftTransferMode = {
  animationIntent: { mode: "none" },
  mode: "new-toolcraft-app",
  referenceInputs: [],
};

export const appProductReadiness: ToolcraftProductReadiness = {
  mode: "product",
  productName: "BG Studio",
  productSummary: "Apply 45 reference-inspired image treatments or custom dithering and export the result.",
  requestedBehavior: "Upload one image, adjust the dither on a canvas sized to the image, and download or copy the finished image.",
  exportIntent: {
    image: { mode: "toolcraft-default" },
    svg: { mode: "not-requested" },
    video: { mode: "not-requested" },
  },
  viewInteraction: {
    mode: "non-spatial",
    reason: "The product edits a flat image on a two-dimensional artboard.",
  },
  interactionOwnership: [...Object.values(ditherTargets), ...Object.values(effectTargets)].map((target) => ({
    id: target,
    target,
    surface: "panel",
    capability: "property-edit",
    selectionScope: { mode: "global" },
    evidence: { source: "usability-analysis", detail: "The effect applies to the entire uploaded image." },
    reason: "Labeled panel controls support repeatable edits and leave the full artwork visible.",
    alternative: { surface: "canvas", reason: "No part of the image is a positional handle for this property." },
  })),
};

export const appAcceptance: readonly ToolcraftComponentAcceptance[] = [
  {
    id: "effects.gallery", kind: "control", target: effectTargets.preset, componentType: "select",
    automated: true, automatedTestName: "renders all 45 looks deterministically while preserving source alpha",
    browser: true, browserTestName: "browser: all reference effects change uploaded image pixels in the right sidebar",
    fixture: "Uploaded color portrait with distinct light and dark regions",
    userAction: "Choose every named treatment through Look in the right sidebar.",
    expectedObservable: "Each choice persistently changes image pixels and survives reload; a decoded PNG contains the treated image.",
    evidence: "product-output",
  },
  {
    id: "canvas.intrinsicSizing",
    kind: "runtime",
    componentType: "canvas",
    canvasSizingCoverage: "intrinsic-media-size",
    automated: true,
    automatedTestName: "sets the canvas to the uploaded image dimensions",
    browser: true,
    browserTestName: "browser: canvas follows the source image dimensions",
    fixture: "Landscape and portrait image uploads",
    userAction: "Replace the image, rotate it, undo and redo the rotation, then reload.",
    expectedObservable: "Canvas dimensions match the current image, swapping axes after quarter-turn rotation and surviving reload.",
    evidence: "media-lifecycle",
  },
  {
    automated: true,
    automatedTestName:
      "declares production reload coverage for the starter schema",
    browser: true,
    browserTestName:
      "browser: app restores exact canvas, values, and panel workspace slices after reload",
    componentType: "persistence",
    evidence: "persistence-state",
    expectedObservable:
      "Canvas size and zoom, their runtime values, and the moved and collapsed Controls workspace remain visibly restored after a real browser reload.",
    fixture: "BG Studio persisted workspace",
    id: "persistence.reload",
    kind: "runtime",
    persistenceCoverage: "reload",
    persistenceSlices: workspacePersistenceSlices,
    target: "canvas.size.width",
    userAction: "Edit Canvas width and zoom, move and collapse Controls, wait for persistence, and reload the page.",
  },
];

export const appControlSectionInventory: readonly ToolcraftControlSectionInventoryEntry[] = [
  {
    id: "background",
    entityId: "background",
    entity: "Output background",
    title: "Background",
    groupingReason: "The background toggle and color are relocated together into Setup.",
    targets: ["export.includeBackground", "appearance.background"],
  },
  {
    id: "source",
    entityId: "image",
    entity: "Source image",
    title: "Source Image",
    groupingReason: "Upload and transform the original image.",
    targets: [sourceTarget],
  },
  {
    id: "dither",
    entityId: "effect",
    entity: "Dither effect",
    title: "Effects",
    groupingReason: "All controls change the same image effect.",
    targets: [...Object.values(ditherTargets), ...Object.values(effectTargets)],
  },
  {
    id: "image-export",
    entityId: "image-export",
    entity: "Image export",
    title: "Image Export",
    groupingReason: "File format and resolution describe the same downloaded image.",
    targets: ["export.image.format", "export.image.resolution"],
  },
];
