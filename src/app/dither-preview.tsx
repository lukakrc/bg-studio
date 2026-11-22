import { useEffect, useLayoutEffect, useMemo, useRef } from "react";

import {
  useToolcraftDispatch,
  useToolcraftMediaPresentationUrls,
  useToolcraftPipeline,
  useToolcraftProductSceneFrame,
  useToolcraftSelector,
} from "@/toolcraft/runtime/react";
import { shouldIncludeToolcraftPreviewBackground } from "@/toolcraft/runtime";

import { appIdentity } from "./app-identity";
import studioIcon from "./assets/bg-studio-icon.png";

import { getDitherImageSize, prepareDitherFrame, retainDitherSource, selectDitherSource } from "./dither-frame";
import styles from "./dither-preview.module.css";
import { effectPresets, effectTargets } from "./effect-presets";
import { ditherTargets } from "./dither-settings";
import { useLookPreviews } from "./look-previews";

const clickResetTargets = new Set<string>([effectTargets.strength, effectTargets.texture, ditherTargets.contrast]);

export function DitherPreview() {
  useLookPreviews();
  const source = useToolcraftSelector(selectDitherSource);
  const media = useMemo(() => source ? [source] : [], [source]);
  const url = useToolcraftMediaPresentationUrls(media).get(source?.id ?? "");
  const resource = source?.resourceRef;
  const { rect } = useToolcraftProductSceneFrame();
  const width = rect?.width ?? 0;
  const height = rect?.height ?? 0;
  const values = useToolcraftSelector((state) => state.values);
  const currentLook = values[effectTargets.preset];
  const viewport = useToolcraftSelector((state) => state.canvas);
  const { zoom } = viewport;
  const imageSize = source ? getDitherImageSize(source) : undefined;
  const needsCanvasSync = viewport.mode !== "finite" || Boolean(
    imageSize && (viewport.size.width !== imageSize.width || viewport.size.height !== imageSize.height),
  );
  const dispatch = useToolcraftDispatch();
  const background = useToolcraftSelector((state) =>
    shouldIncludeToolcraftPreviewBackground({ state }) ? String(state.values["appearance.background"]) : undefined,
  );
  const pipeline = useToolcraftPipeline();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latestImport = useToolcraftSelector((state) => {
    const patch = state.history.undo.at(-1);
    return patch?.label === "Import media" ? patch : undefined;
  });
  const framedResource = useRef<string | null>(null);
  const framedImport = useRef<typeof latestImport>(undefined);
  const initialMedia = useToolcraftSelector((state) => state.mediaAssets[0]);
  const initialResource = useRef(initialMedia?.assetKind === "image" ? initialMedia.resourceRef : undefined);

  useLayoutEffect(() => {
    const toolbar = document.querySelector('[data-toolcraft-inspect-toolbar="true"]');
    if (!toolbar) return;

    function formatZoomReadout() {
      const readout = toolbar?.querySelector("span[data-panel-drag-ignore]");
      const number = readout?.firstChild;
      if (number?.nodeType !== Node.TEXT_NODE) return;

      // Keep the exact zoom in canvas state and shorten only the toolbar label.
      const text = number.nodeValue ?? "";
      const fractional = /^(\d+\.\d+)(%?)$/.exec(text);
      if (fractional) number.nodeValue = Math.round(Number(fractional[1])) + fractional[2];
    }

    formatZoomReadout();
    const observer = new MutationObserver(formatZoomReadout);
    observer.observe(toolbar, { characterData: true, childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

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
    function handleLookArrow(event: KeyboardEvent) {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!(event.target instanceof HTMLElement)) return;

      const trigger = event.target.closest('[role="combobox"][aria-expanded="false"]');
      if (!trigger?.closest(`[data-toolcraft-control-target="${effectTargets.preset}"]`)) return;

      event.preventDefault();
      event.stopPropagation();

      const currentIndex = effectPresets.findIndex(({ id }) => id === currentLook);
      const nextLook = effectPresets[currentIndex + (event.key === "ArrowDown" ? 1 : -1)];
      if (nextLook) {
        dispatch({ type: "controls.setValue", target: effectTargets.preset, value: nextLook.id });
      }
    }

    document.addEventListener("keydown", handleLookArrow, true);
    return () => document.removeEventListener("keydown", handleLookArrow, true);
  }, [currentLook, dispatch]);

  useEffect(() => {
    function handleSliderValueClick(event: MouseEvent) {
      if (event.button !== 0 || !(event.target instanceof HTMLElement)) return;
      const valueButton = event.target.closest('button[aria-label^="Edit "]');
      const target = valueButton
        ?.closest<HTMLElement>("[data-toolcraft-control-target]")
        ?.dataset.toolcraftControlTarget;
      if (!target || !clickResetTargets.has(target)) return;
      if (event.type === "click" && event.detail === 0) return;

      // The built-in value editor can activate on release as well as click.
      event.stopPropagation();
      if (event.type === "click") {
        event.preventDefault();
        dispatch({ type: "controls.resetTargets", targets: [target], label: "Reset slider value" });
      }
    }

    const pointerEvents = ["pointerup", "mouseup", "click"] as const;
    for (const eventName of pointerEvents) {
      document.addEventListener(eventName, handleSliderValueClick, true);
    }
    return () => {
      for (const eventName of pointerEvents) {
        document.removeEventListener(eventName, handleSliderValueClick, true);
      }
    };
  }, [dispatch]);

  useEffect(() => {
    document.title = appIdentity.title;

    const favicon = document.createElement("link");
    favicon.rel = "icon";
    favicon.type = "image/png";
    favicon.sizes.add("64x64");
    favicon.href = studioIcon;
    document.head.append(favicon);

    const panel = document.querySelector('[data-panel-type="controls"]');
    const icon = document.createElement("img");
    icon.src = studioIcon;
    icon.alt = "";
    icon.width = 18;
    icon.height = 18;
    icon.draggable = false;
    icon.className = styles.panelIcon;

    function placeIcon() {
      const title = panel?.querySelector('[data-slot="properties-panel-header"] > p');
      if (!title || icon.parentElement === title) return;
      title.classList.add(styles.panelTitle);
      title.prepend(icon);
    }

    placeIcon();
    // The runtime can remount the header when resetting controls.
    const observer = new MutationObserver(placeIcon);
    if (panel) observer.observe(panel, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      icon.parentElement?.classList.remove(styles.panelTitle);
      icon.remove();
      favicon.remove();
    };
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
      if (zoom !== 100 || viewport.offset.x !== 0 || viewport.offset.y !== 0) return;
    }

    const viewportWidth = canvasViewport.clientWidth;
    const viewportHeight = canvasViewport.clientHeight;
    const panel = document.querySelector('[data-panel-type="controls"]');
    const panelSpace = viewportWidth >= 760 ? (panel?.getBoundingClientRect().width || 308) + 12 : 0;
    const usableWidth = Math.max(1, viewportWidth - panelSpace - 64);
    const usableHeight = Math.max(1, viewportHeight - 100);
    const fittedZoom = 100 * Math.min(usableWidth / width, usableHeight / height);

    dispatch({
      type: "canvas.setViewport",
      offset: { x: -panelSpace / 2, y: 0 },
      zoom: fittedZoom,
    });
  }, [dispatch, height, latestImport, needsCanvasSync, resource, url, viewport.offset, width, zoom]);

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
