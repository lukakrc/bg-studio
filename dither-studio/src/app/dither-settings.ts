export const sourceTarget = "source.image";

export const defaults = {
  algorithm: "bayer",
  pixelSize: 4,
  contrast: 100,
  shadow: "#152B25",
  highlight: "#F2F3CE",
} as const;

export const ditherTargets = {
  algorithm: "dither.algorithm",
  pixelSize: "dither.pixelSize",
  contrast: "dither.contrast",
  shadow: "dither.shadow",
  highlight: "dither.highlight",
} as const;

export const maxGridEdge = 1024;
