import { defineToolcraft } from "@/toolcraft/runtime";

import { appIdentity } from "./app-identity";
import { defaults, ditherTargets, sourceTarget } from "./dither-settings";

const always = { mode: "always" } as const;
const appearance = {
  applicability: always,
  performanceRole: "responsiveness",
  performanceReason: "Changes the look of the sampled image.",
} as const;

export const appSchema = defineToolcraft({
  identity: appIdentity,
  canvas: {
    enabled: true,
    upload: true,
    sizing: { mode: "editable-output" },
    renderScale: true,
  },
  panels: {
    controls: {
      title: "Dither Studio",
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
          title: "Dither",
          controls: {
            algorithm: {
              ...appearance,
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
              type: "color",
              label: "Shadows",
              target: ditherTargets.shadow,
              defaultValue: defaults.shadow,
              semanticGroup: "ink",
            },
            highlight: {
              ...appearance,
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
