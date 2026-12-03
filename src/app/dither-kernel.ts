import { applyContrast, bayerThreshold, luminance, parseColor } from "./pixel-math";

type ErrorTap = readonly [dx: number, dy: number, weight: number];

const floydSteinbergTaps: readonly ErrorTap[] = [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]];
const atkinsonTaps: readonly ErrorTap[] = [
  [1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8],
];

/** Two-tone dithers `image` in place with an ordered or error-diffusion pattern. */
export function ditherPixels(
  { data, width, height }: ImageData,
  algorithm: string,
  contrast: number,
  shadow: string,
  highlight: string,
): void {
  const dark = parseColor(shadow);
  const light = parseColor(highlight);
  const taps = algorithm === "floyd" ? floydSteinbergTaps : atkinsonTaps;
  const errors = algorithm === "bayer" ? null : new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const offset = index * 4;
      if (data[offset + 3] === 0) continue;

      const tone = applyContrast(luminance(data[offset], data[offset + 1], data[offset + 2]), contrast);
      const corrected = tone + (errors?.[index] ?? 0);
      const threshold = errors ? 0.5 : bayerThreshold(x, y);
      const level = corrected >= threshold ? 1 : 0;
      data.set(level ? light : dark, offset);

      if (errors) {
        const error = (corrected - level) * data[offset + 3] / 255;
        for (const [dx, dy, weight] of taps) {
          const nextX = x + dx;
          const nextY = y + dy;
          if (nextX >= 0 && nextX < width && nextY < height) {
            errors[nextY * width + nextX] += error * weight;
          }
        }
      }
    }
  }
}
