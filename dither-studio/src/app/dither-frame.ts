import type {
  ToolcraftImageAsset,
  ToolcraftRendererPipelineClient,
  ToolcraftSceneRect,
  ToolcraftState,
} from "@/toolcraft/runtime";

import { ditherPixels } from "./dither-kernel";
import { rendererPipelineRegistration } from "./dither-pipeline";
import { defaults, ditherTargets, maxGridEdge, sourceTarget } from "./dither-settings";

const retainedSources = new Map<string, Promise<HTMLImageElement>>();

export function retainDitherSource(resource: string, url: string): () => void {
  const image = new Image();
  image.src = url;
  const decoded = image.decode().then(() => image);
  // A source can be replaced before its first render requests the decode.
  void decoded.catch(() => undefined);
  retainedSources.set(resource, decoded);
  return () => {
    if (retainedSources.get(resource) === decoded) retainedSources.delete(resource);
  };
}

export function selectDitherSource(state: Pick<ToolcraftState, "mediaAssets">) {
  return state.mediaAssets.find((asset): asset is ToolcraftImageAsset =>
    asset.assetKind === "image" && asset.sourceTarget === sourceTarget && asset.lifecycle === "ready",
  );
}

function getRotatedSize(width: number, height: number, rotation: number) {
  return rotation % 180 === 0 ? { width, height } : { width: height, height: width };
}

export function getDitherBounds(state: Readonly<ToolcraftState>): ToolcraftSceneRect[] {
  const source = selectDitherSource(state);
  if (!source?.size) return [];
  const { width, height } = getRotatedSize(source.size.width, source.size.height, source.transform?.rotationDeg ?? 0);
  // Whole-pixel edges keep the preview and the outward-rounded export frame identical.
  return [{ x: Math.round(-width / 2), y: Math.round(-height / 2), width, height }];
}

function readSettings(values: ToolcraftState["values"]) {
  return {
    algorithm: String(values[ditherTargets.algorithm] ?? defaults.algorithm),
    pixelSize: Number(values[ditherTargets.pixelSize] ?? defaults.pixelSize),
    contrast: Number(values[ditherTargets.contrast] ?? defaults.contrast),
    shadow: String(values[ditherTargets.shadow] ?? defaults.shadow),
    highlight: String(values[ditherTargets.highlight] ?? defaults.highlight),
  };
}

export async function prepareDitherFrame(
  frame: ToolcraftSceneRect,
  source: ToolcraftImageAsset,
  values: ToolcraftState["values"],
  pipeline: ToolcraftRendererPipelineClient | null,
) {
  const entry = retainedSources.get(source.resourceRef);
  if (!entry) throw new Error("The image is still loading.");

  const image = await entry;
  const settings = readSettings(values);
  const rotation = source.transform?.rotationDeg ?? 0;
  const flipX = source.transform?.flipHorizontal ? -1 : 1;
  const flipY = source.transform?.flipVertical ? -1 : 1;
  const size = getRotatedSize(image.naturalWidth, image.naturalHeight, rotation);
  const fit = Math.min(frame.width / size.width, frame.height / size.height);
  const width = size.width * fit;
  const height = size.height * fit;
  const cell = Math.max(settings.pixelSize, width / maxGridEdge, height / maxGridEdge);
  const gridWidth = Math.max(1, Math.round(width / cell));
  const gridHeight = Math.max(1, Math.round(height / cell));

  const compute = () => {
    const grid = document.createElement("canvas");
    grid.width = gridWidth;
    grid.height = gridHeight;
    const sample = grid.getContext("2d", { willReadFrequently: true });
    if (!sample) throw new Error("Could not allocate the dither grid.");

    sample.translate(gridWidth / 2, gridHeight / 2);
    sample.rotate(rotation * Math.PI / 180);
    sample.scale(flipX, flipY);
    const drawn = getRotatedSize(gridWidth, gridHeight, rotation);
    sample.drawImage(image, -drawn.width / 2, -drawn.height / 2, drawn.width, drawn.height);
    const pixels = sample.getImageData(0, 0, gridWidth, gridHeight);
    ditherPixels(pixels, settings.algorithm, settings.contrast, settings.shadow, settings.highlight);
    sample.putImageData(pixels, 0, 0);
    return grid;
  };

  const grid = pipeline
    ? await pipeline.runPass(rendererPipelineRegistration.getPass("dither"), {
        "source.resource": source.resourceRef,
        "source.transform": rotation + ":" + flipX + ":" + flipY,
        "grid.width": gridWidth,
        "grid.height": gridHeight,
        [ditherTargets.algorithm]: settings.algorithm,
        [ditherTargets.pixelSize]: settings.pixelSize,
        [ditherTargets.contrast]: settings.contrast,
        [ditherTargets.shadow]: settings.shadow,
        [ditherTargets.highlight]: settings.highlight,
      }, compute)
    : compute();

  return (context: CanvasRenderingContext2D) => {
    context.imageSmoothingEnabled = false;
    context.drawImage(grid, frame.x + (frame.width - width) / 2, frame.y + (frame.height - height) / 2, width, height);
  };
}
