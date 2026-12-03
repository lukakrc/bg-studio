/** 4×4 ordered-dither thresholds, row-major, in the range 0–15. */
export const bayer4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
] as const;

/** Bayer threshold for a cell, normalized to the open interval (0, 1). */
export function bayerThreshold(x: number, y: number): number {
  return (bayer4[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
}

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

/** Parses `#rrggbb` into `[r, g, b]` channel values. */
export function parseColor(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** Rec. 709 relative luminance of 0–255 channels, normalized to 0–1. */
export function luminance(red: number, green: number, blue: number): number {
  return (red * 0.2126 + green * 0.7152 + blue * 0.0722) / 255;
}

/** Scales a 0–1 tone around the midpoint by a contrast percentage. */
export function applyContrast(tone: number, contrast: number): number {
  return clamp01((tone - 0.5) * contrast / 100 + 0.5);
}
