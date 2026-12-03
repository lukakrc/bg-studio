import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

import {
  useToolcraftDispatch,
  useToolcraftMediaPresentationUrls,
  useToolcraftPipeline,
  useToolcraftProductSceneFrame,
  useToolcraftSelector,
} from "@/toolcraft/runtime/react";
import { shouldIncludeToolcraftPreviewBackground } from "@/toolcraft/runtime";

import { getDitherImageSize, prepareDitherFrame, retainDitherSource, selectDitherSource } from "./dither-frame";
import styles from "./dither-preview.module.css";
import { effectTargets } from "./effect-presets";
import { useLookPreviews } from "./look-previews";
import { getControlsPanelInset, useStudioChrome } from "./studio-chrome";

/** Browser-safe limits for the preview canvas backing store. */
const maxBackingEdge = 8192;
const maxBackingArea = 16_777_216;
/** Breathing room kept around an image when it is fitted to the viewport. */
const fitMargin = { horizontal: 64, vertical: 100 };

/** Backing-pixel ratio for crisp output at the current zoom, capped to browser canvas limits. */
function getBackingRatio(width: number, height: number, zoom: number, renderScale: number) {
  return Math.min(
    window.devicePixelRatio * (zoom / 100) * renderScale,
    maxBackingEdge / Math.max(width, height),
    Math.sqrt(maxBackingArea / (width * height)),
  );
}

/** Zoom and offset that fit an image into the canvas area left of the docked controls panel. */
function getFittedViewport(viewport: HTMLElement, width: number, height: number) {
  const panelInset = getControlsPanelInset(viewport.clientWidth);
  const usableWidth = Math.max(1, viewport.clientWidth - panelInset - fitMargin.horizontal);
  const usableHeight = Math.max(1, viewport.clientHeight - fitMargin.vertical);
  return {
    offset: { x: -panelInset / 2, y: 0 },
    zoom: 100 * Math.min(usableWidth / width, usableHeight / height),
  };
}

export function DitherPreview() {
  const dispatch = useToolcraftDispatch();
  const pipeline = useToolcraftPipeline();
  const values = useToolcraftSelector((state) => state.values);
  const viewport = useToolcraftSelector((state) => state.canvas);
  const { zoom } = viewport;

  useLookPreviews();
  useStudioChrome(values[effectTargets.preset]);

  const source = useToolcraftSelector(selectDitherSource);
  const media = useMemo(() => source ? [source] : [], [source]);
  const url = useToolcraftMediaPresentationUrls(media).get(source?.id ?? "");
  const resource = source?.resourceRef;
  const { rect } = useToolcraftProductSceneFrame();
  const width = rect?.width ?? 0;
  const height = rect?.height ?? 0;
  const imageSize = source ? getDitherImageSize(source) : undefined;
  const needsCanvasSync = viewport.mode !== "finite" || Boolean(
    imageSize && (viewport.size.width !== imageSize.width || viewport.size.height !== imageSize.height),
  );
  const background = useToolcraftSelector((state) =>
    shouldIncludeToolcraftPreviewBackground({ state }) ? String(state.values["appearance.background"]) : undefined,
  );
  const latestImport = useToolcraftSelector((state) => {
    const patch = state.history.undo.at(-1);
    return patch?.label === "Import media" ? patch : undefined;
  });
  const initialMedia = useToolcraftSelector((state) => state.mediaAssets[0]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const framedResource = useRef<string | null>(null);
  const framedImport = useRef<typeof latestImport>(undefined);
  const initialResource = useRef(initialMedia?.assetKind === "image" ? initialMedia.resourceRef : undefined);

  // Keep the finite canvas exactly the size of the (possibly rotated) image.
  useLayoutEffect(() => {
    if (!needsCanvasSync) return;

    // Uploads resize through the runtime. Reconcile restored or rotated images without adding history.
    dispatch({
      type: "canvas.applySettings",
      mode: "finite",
      size: imageSize ?? viewport.size,
      history: "skip",
    });
  }, [dispatch, imageSize, needsCanvasSync, viewport.size]);

  useEffect(() => {
    if (resource && url) return retainDitherSource(resource, url);
  }, [resource, url]);

  // Fit each newly shown image to the viewport once.
  useEffect(() => {
    if (!resource) {
      framedResource.current = null;
      return;
    }
    const canvasViewport = canvasRef.current?.closest<HTMLElement>('[data-slot="toolcraft-runtime-canvas"]');
    if (!canvasViewport || !url || !width || !height || needsCanvasSync) return;
    // Reuploading identical bytes can reuse the same resource.
    const newImport = latestImport && latestImport !== framedImport.current;
    if (framedResource.current === resource && !newImport) return;

    framedResource.current = resource;
    if (latestImport) framedImport.current = latestImport;
    if (initialResource.current === resource) {
      initialResource.current = undefined;
      // A restored session keeps the viewport the user left it in.
      if (zoom !== 100 || viewport.offset.x !== 0 || viewport.offset.y !== 0) return;
    }

    dispatch({ type: "canvas.setViewport", ...getFittedViewport(canvasViewport, width, height) });
  }, [dispatch, height, latestImport, needsCanvasSync, resource, url, viewport.offset, width, zoom]);

  // Render the look into the preview canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source || !url || !width || !height) return;
    let current = true;
    const frame = { x: 0, y: 0, width, height };

    void prepareDitherFrame(frame, source, values, pipeline).then((draw) => {
      if (!current) return;
      const ratio = getBackingRatio(width, height, zoom, Number(values["canvas.renderScale"] ?? 2));
      const backingWidth = Math.max(1, Math.round(width * ratio));
      const backingHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== backingWidth) canvas.width = backingWidth;
      if (canvas.height !== backingHeight) canvas.height = backingHeight;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      context.clearRect(0, 0, width, height);
      draw(context);
    }, () => {
      if (current) canvas.getContext("2d")?.clearRect(0, 0, width, height);
    });

    return () => { current = false; };
  }, [source, url, width, height, values, pipeline, zoom]);

  return (
    <canvas
      key={resource}
      ref={canvasRef}
      className={styles.preview}
      style={{ backgroundColor: background }}
      data-toolcraft-product-output=""
      role="img"
      aria-label={source ? "Effect preview of " + source.fileName : "Image preview"}
    />
  );
}
