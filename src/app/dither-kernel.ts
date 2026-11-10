const bayer = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const floyd = [[1, 0, 7 / 16], [-1, 1, 3 / 16], [0, 1, 5 / 16], [1, 1, 1 / 16]];
const atkinson = [[1, 0, 1 / 8], [2, 0, 1 / 8], [-1, 1, 1 / 8], [0, 1, 1 / 8], [1, 1, 1 / 8], [0, 2, 1 / 8]];

function rgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

export function ditherPixels(
  { data, width, height }: ImageData,
  algorithm: string,
  contrast: number,
  shadow: string,
  highlight: string,
): void {
  const dark = rgb(shadow);
  const light = rgb(highlight);
  const taps = algorithm === "floyd" ? floyd : atkinson;
  const errors = algorithm === "bayer" ? null : new Float32Array(width * height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const offset = index * 4;
      if (data[offset + 3] === 0) continue;

      const luma = (data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722) / 255;
      const tone = Math.max(0, Math.min(1, (luma - 0.5) * contrast / 100 + 0.5));
      const corrected = tone + (errors?.[index] ?? 0);
      const threshold = errors ? 0.5 : (bayer[(y % 4) * 4 + x % 4] + 0.5) / 16;
      const level = corrected >= threshold ? 1 : 0;
      const color = level ? light : dark;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];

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
