import { defineToolcraft } from "@/toolcraft/runtime";

import defaultPainting from "./assets/the-molo-venice.webp?inline";

import { effectPresets, effectTargets } from "./effect-presets";

import { appIdentity } from "./app-identity";
import { defaults, ditherTargets, sourceTarget } from "./dither-settings";

const always = { mode: "always" } as const;
const appearance = {
  applicability: always,
  performanceRole: "responsiveness",
  performanceReason: "Changes the look of the sampled image.",
} as const;

const studioSchema = defineToolcraft({
  identity: appIdentity,
  settingsTransfer: { fileName: "bg-studio-settings.json" },
  canvas: {
    enabled: true,
    upload: true,
    sizing: { mode: "intrinsic-media" },
    renderScale: true,
  },
  media: {
    defaultAssets: [{
      id: "the-molo-venice",
      assetKind: "image",
      fileName: "The_Molo_Venice.webp",
      mimeType: "image/webp",
      size: { width: 2690, height: 1642, unit: "px" },
      sourceTarget,
      dataUrl: defaultPainting,
    }],
  },
  panels: {
    controls: {
      title: appIdentity.title,
      sections: [
        {
          id: "source",
          title: "Source Image",
          controls: {
            source: {
              type: "fileDrop",
              assetKind: "image",
              label: "Image",
              target: sourceTarget,
              applicability: always,
              performanceRole: "responsiveness",
              performanceReason: "The source is sampled at the bounded effect resolution.",
            },
          },
        },
        {
          id: "dither",
          title: "Effects",
          controls: {
            preset: {
              ...appearance, type: "select", label: "Look",
              description: "45 reference-inspired treatments, plus the original image and custom dithering. Motion references are rendered as still-image treatments.",
              target: effectTargets.preset, defaultValue: "custom-dither",
              options: effectPresets.map((item) => ({ label: item.name, value: item.id })),
              semanticGroup: "look",
            },
            strength: {
              ...appearance, type: "slider", label: "Strength", target: effectTargets.strength,
              defaultValue: 100, min: 0, max: 100, step: 1, unit: "%", sliderValueKind: "continuous",
              semanticGroup: "look", applicability: { mode: "conditional", all: [{ target: effectTargets.preset, notEquals: "original" }] },
            },
            texture: {
              ...appearance, type: "slider", label: "Texture scale", target: effectTargets.texture,
              defaultValue: 50, min: 0, max: 100, step: 1, unit: "%", sliderValueKind: "continuous",
              semanticGroup: "look", applicability: { mode: "conditional", all: [{ target: effectTargets.preset, notOneOf: ["original", "custom-dither"] }] },
            },
            algorithm: {
              ...appearance,
              semanticGroup: "look",
              applicability: { mode: "conditional", all: [{ target: effectTargets.preset, equals: "custom-dither" }] },
              type: "select",
              label: "Pattern",
              description: "Ordered makes a regular grid. Floyd–Steinberg follows detail. Atkinson gives a lighter retro texture.",
              target: ditherTargets.algorithm,
              defaultValue: defaults.algorithm,
              options: [
                { label: "Ordered (Bayer)", value: "bayer" },
                { label: "Floyd–Steinberg", value: "floyd" },
                { label: "Atkinson", value: "atkinson" },
              ],
            },
            pixelSize: {
              ...appearance,
              semanticGroup: "look",
              applicability: { mode: "conditional", all: [{ target: effectTargets.preset, equals: "custom-dither" }] },
              type: "slider",
              label: "Pixel size",
              description: "Increase to make the dither cells coarser.",
              target: ditherTargets.pixelSize,
              defaultValue: defaults.pixelSize,
              sliderValueKind: "continuous",
              min: 2,
              max: 16,
              step: 1,
              unit: "px",
              performanceRole: "workload",
              performanceReason: "Smaller cells require a larger effect grid.",
            },
            contrast: {
              ...appearance,
              semanticGroup: "look",
              applicability: { mode: "conditional", all: [{ target: effectTargets.preset, notEquals: "original" }] },
              type: "slider",
              label: "Contrast",
              description: "Push tones away from or toward the midpoint before dithering.",
              target: ditherTargets.contrast,
              defaultValue: defaults.contrast,
              sliderValueKind: "continuous",
              min: 25,
              max: 200,
              step: 1,
              unit: "%",
            },
            shadow: {
              ...appearance,
              applicability: { mode: "conditional", all: [{ target: effectTargets.preset, equals: "custom-dither" }] },
              type: "color",
              label: "Shadows",
              target: ditherTargets.shadow,
              defaultValue: defaults.shadow,
              semanticGroup: "ink",
            },
            highlight: {
              ...appearance,
              applicability: { mode: "conditional", all: [{ target: effectTargets.preset, equals: "custom-dither" }] },
              type: "color",
              label: "Highlights",
              target: ditherTargets.highlight,
              defaultValue: defaults.highlight,
              semanticGroup: "ink",
            },
          },
        },
        {
          id: "background",
          title: "Background",
          controls: {
            include: {
              ...appearance,
              type: "switch",
              label: "Include",
              target: "export.includeBackground",
              defaultValue: false,
            },
            color: {
              ...appearance,
              type: "color",
              label: false,
              target: "appearance.background",
              defaultValue: "#FFFFFF",
            },
          },
          layoutGroups: [{ columns: 2, controls: ["include", "color"], layout: "inline" }],
        },
        {
          id: "image-export",
          title: "Image Export",
          controls: {
            format: {
              ...appearance,
              type: "select",
              label: "Format",
              target: "export.image.format",
              defaultValue: "png",
              options: [{ label: "PNG", value: "png" }, { label: "JPG", value: "jpg" }],
            },
            resolution: {
              ...appearance,
              type: "select",
              label: "Resolution",
              target: "export.image.resolution",
              defaultValue: "4k",
              options: [
                { label: "2K", value: "2k" },
                { label: "4K", value: "4k" },
                { label: "8K", value: "8k" },
              ],
            },
          },
          layoutGroups: [{ columns: 2, controls: ["format", "resolution"], layout: "inline" }],
        },
        {
          id: "output",
          controls: {
            actions: {
              type: "panelActions",
              target: "actions.output",
              applicability: always,
              actions: [
                { label: "Copy", value: "copy.png", role: "copy-output", icon: "copy", variant: "outline" },
                { label: "Export PNG", value: "export.png", role: "export-image", icon: "upload-simple", variant: "default" },
              ],
            },
          },
        },
      ],
    },
  },
  toolbar: { history: true, radar: true, zoom: true },
});


// Keep Setup defaults available to the runtime while hiding its sidebar section.
export const appSchema = {
  ...studioSchema,
  panels: {
    ...studioSchema.panels,
    controls: {
      ...studioSchema.panels.controls!,
      sections: [
        ...studioSchema.panels.controls!.sections.filter((section) => section.id === "dither"),
        ...studioSchema.panels.controls!.sections
          .filter((section) => section.id !== "dither")
          .map((section) =>
            section.id === "runtime.setup"
              ? { ...section, visibleWhen: { target: "runtime.settingsTransfer", oneOf: [] } }
              : section,
          ),
      ],
    },
  },
};
