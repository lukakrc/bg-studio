import { useEffect } from "react";

import { ditherPixels } from "./dither-kernel";
import { defaults } from "./dither-settings";
import { applyEffectPixels, drawScreenTexture } from "./effect-kernel";
import { effectPresets, effectTargets, type EffectPreset } from "./effect-presets";
import styles from "./look-previews.module.css";

const previewSize = 64;
const previewSelector = "canvas[data-bg-look-preview]";
const presetsByName = new Map(effectPresets.map((preset) => [preset.name, preset]));

function makeSample(context: CanvasRenderingContext2D) {
  const gradient = context.createLinearGradient(0, 0, previewSize, previewSize);
  gradient.addColorStop(0, "#19274d");
  gradient.addColorStop(0.52, "#a86591");
  gradient.addColorStop(1, "#fff0be");
  context.fillStyle = gradient;
  context.fillRect(0, 0, previewSize, previewSize);
  context.fillStyle = "#f5d0a9";
  context.beginPath();
  context.arc(38, 22, 13, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#32436a";
  context.beginPath();
  context.moveTo(0, 52);
  context.lineTo(22, 27);
  context.lineTo(52, 63);
  context.lineTo(0, 64);
  context.fill();
  return context.getImageData(0, 0, previewSize, previewSize);
}

export function useLookPreviews() {
  useEffect(() => {
    const sampleCanvas = document.createElement("canvas");
    sampleCanvas.width = sampleCanvas.height = previewSize;
    const sampleContext = sampleCanvas.getContext("2d");
    if (!sampleContext) return;
    const sample = makeSample(sampleContext);
    const previews = new Map<string, HTMLCanvasElement>();

    function attachPreview(container: Element, preset: EffectPreset) {
      const existing = container.querySelector<HTMLCanvasElement>(previewSelector);
      if (existing?.dataset.bgLookPreview === preset.id) return;

      const canvas = existing ?? document.createElement("canvas");
      canvas.width = canvas.height = previewSize;
      canvas.className = styles.lookPreview;
      canvas.dataset.bgLookPreview = preset.id;
      canvas.setAttribute("aria-hidden", "true");
      const context = canvas.getContext("2d");
      if (!context) return;

      let preview = previews.get(preset.id);
      if (!preview) {
        const pixels = new ImageData(new Uint8ClampedArray(sample.data), previewSize, previewSize);
        if (preset.id === "custom-dither") {
          ditherPixels(pixels, defaults.algorithm, defaults.contrast, defaults.shadow, defaults.highlight);
        } else {
          applyEffectPixels(pixels, preset, { strength: 100, texture: 50, contrast: 100 });
        }
        context.putImageData(pixels, 0, 0);
        if (preset.family === "ascii" || preset.family === "halftone") {
          drawScreenTexture(context, pixels, preset, 50);
        }
        preview = document.createElement("canvas");
        preview.width = preview.height = previewSize;
        preview.getContext("2d")?.drawImage(canvas, 0, 0);
        previews.set(preset.id, preview);
      } else {
        context.drawImage(preview, 0, 0);
      }

      if (!existing) container.prepend(canvas);
    }

    function syncPreviews() {
      const trigger = document.querySelector<HTMLElement>(
        `[data-toolcraft-control-target="${effectTargets.preset}"] [role="combobox"]`,
      );
      trigger?.classList.add(styles.lookTrigger);
      const value = trigger?.querySelector('[data-slot="select-value"]');
      const selected = presetsByName.get(trigger?.title ?? "");
      if (value && selected) attachPreview(value, selected);

      const popupId = trigger?.getAttribute("aria-controls");
      const popup = popupId ? document.getElementById(popupId) : null;
      for (const option of popup?.querySelectorAll('[role="option"]') ?? []) {
        const text = option.querySelector('[data-slot="select-item-text"]')?.textContent?.trim();
        const preset = text ? presetsByName.get(text) : undefined;
        if (preset) {
          option.classList.add(styles.lookOption);
          attachPreview(option, preset);
        }
      }
    }

    syncPreviews();
    const observer = new MutationObserver(syncPreviews);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-controls", "aria-expanded", "title"],
    });
    return () => {
      observer.disconnect();
      document.querySelectorAll(previewSelector).forEach((preview) => preview.remove());
      document.querySelectorAll(`.${styles.lookTrigger}, .${styles.lookOption}`).forEach((element) => {
        element.classList.remove(styles.lookTrigger, styles.lookOption);
      });
    };
  }, []);
}
