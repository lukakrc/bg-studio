import { useEffect, useMemo, useRef } from "react";

import {
  useToolcraftDispatch,
  useToolcraftMediaPresentationUrls,
  useToolcraftPipeline,
  useToolcraftProductSceneFrame,
  useToolcraftSelector,
} from "@/toolcraft/runtime/react";
import { shouldIncludeToolcraftPreviewBackground } from "@/toolcraft/runtime";

import { appIdentity } from "./app-identity";

import { prepareDitherFrame, retainDitherSource, selectDitherSource } from "./dither-frame";
import styles from "./dither-preview.module.css";

export function DitherPreview() {
  const source = useToolcraftSelector(selectDitherSource);
  const media = useMemo(() => source ? [source] : [], [source]);
  const url = useToolcraftMediaPresentationUrls(media).get(source?.id ?? "");
  const resource = source?.resourceRef;
  const { rect } = useToolcraftProductSceneFrame();
  const width = rect?.width ?? 0;
  const height = rect?.height ?? 0;
  const values = useToolcraftSelector((state) => state.values);
  const viewport = useToolcraftSelector((state) => state.canvas);
  const { zoom } = viewport;
  const dispatch = useToolcraftDispatch();
  const background = useToolcraftSelector((state) =>
    shouldIncludeToolcraftPreviewBackground({ state }) ? String(state.values["appearance.background"]) : undefined,
  );
  const pipeline = useToolcraftPipeline();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hasFramedSource = useRef(false);

  useEffect(() => {
    document.title = appIdentity.title;
  }, []);

  useEffect(() => {
    // Place after the runtime panel completes its first viewport measurement.
    let placementFrame = 0;
    const frame = requestAnimationFrame(() => {
      placementFrame = requestAnimationFrame(() => {
        dispatch({ type: "panels.update", panelId: "controls", patch: { snapEdge: "right", offset: { x: 0, y: 0 } } });
      });
    });
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(placementFrame); };
  }, [dispatch]);

  useEffect(() => {
    if (resource && url) return retainDitherSource(resource, url);
  }, [resource, url]);

  useEffect(() => {
    if (!url || !width || !height || hasFramedSource.current) return;
    hasFramedSource.current = true;
    if (zoom !== 100 || viewport.offset.x !== 0 || viewport.offset.y !== 0) return;

    const panelSpace = window.innerWidth >= 760 ? 320 : 0;
    const usableWidth = window.innerWidth - panelSpace - 64;
    const usableHeight = window.innerHeight - 100;
    const fittedZoom = Math.min(100, Math.floor(100 * Math.min(usableWidth / width, usableHeight / height)));
    dispatch({
      type: "canvas.setViewport",
      offset: { x: -panelSpace / 2, y: 0 },
      zoom: fittedZoom,
    });
  }, [dispatch, height, url, viewport.offset, width, zoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !source || !url || !width || !height) return;
    let current = true;
    const frame = { x: 0, y: 0, width, height };

    void prepareDitherFrame(frame, source, values, pipeline).then((draw) => {
      if (!current) return;
      const ratio = Math.min(
        window.devicePixelRatio * (zoom / 100) * Number(values["canvas.renderScale"] ?? 2),
        8192 / Math.max(width, height),
        Math.sqrt(16_777_216 / (width * height)),
      );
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
