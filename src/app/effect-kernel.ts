import { ditherPixels } from "./dither-kernel";
import { customDitherId, hasScreenTexture, type EffectPreset } from "./effect-presets";
import { applyContrast, bayerThreshold, clamp01, luminance, parseColor } from "./pixel-math";

export type EffectSettings = { strength: number; texture: number; contrast: number };
export type LookSettings = Omit<EffectSettings, "strength"> & { algorithm: string; shadow: string; highlight: string };

const fallbackPalette = ["#101020", "#7788aa", "#ffffff"];
const asciiRamp = " .,:;i1tfLCG08@";

const clampByte = (v: number) => Math.max(0, Math.min(255, v));
/** Maps the 0–100 texture slider to the multiplier every treatment scales its features by. */
const textureScale = (texture: number) => 0.35 + texture / 65;
const noise = (x: number, y: number) => {
  let n = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295 - 0.5;
};

// Sliding-window separable blur keeps work linear in image area for every radius.
function blurPixels(data: Uint8ClampedArray, width: number, height: number, radius: number) {
  if (radius < 1) return data;
  const temp = new Uint8ClampedArray(data.length);
  const out = new Uint8ClampedArray(data.length);
  const span = radius * 2 + 1;
  for (let axis = 0; axis < 2; axis++) {
    const src = axis === 0 ? data : temp;
    const dst = axis === 0 ? temp : out;
    const major = axis === 0 ? height : width;
    const minor = axis === 0 ? width : height;
    const index = (a: number, b: number) => (axis === 0 ? a * width + b : b * width + a) * 4;
    for (let a = 0; a < major; a++) {
      const sum = [0, 0, 0, 0];
      for (let b = -radius; b <= radius; b++) {
        const i = index(a, Math.max(0, Math.min(minor - 1, b)));
        for (let c = 0; c < 4; c++) sum[c] += src[i + c];
      }
      for (let b = 0; b < minor; b++) {
        const i = index(a, b);
        const leave = index(a, Math.max(0, b - radius));
        const enter = index(a, Math.min(minor - 1, b + radius + 1));
        for (let c = 0; c < 4; c++) {
          dst[i + c] = sum[c] / span;
          sum[c] += src[enter + c] - src[leave + c];
        }
      }
    }
  }
  return out;
}

export function applyEffectPixels(image: ImageData, preset: EffectPreset, settings: EffectSettings): void {
  if (preset.family === "original") return;
  const { data, width, height } = image;
  const original = new Uint8ClampedArray(data);
  const scale = Math.min(width, height) / 700;
  const texture = textureScale(settings.texture);
  const blurred = blurPixels(original, width, height, Math.round((preset.blur ?? 0) * texture * scale));
  const palette = (preset.palette ?? fallbackPalette).map(parseColor);
  const amount = settings.strength / 100;
  const cell = Math.max(2, Math.round(6 * texture * scale));
  const ribs = Math.max(3, 16 * texture * scale);
  const chroma = (preset.chroma ?? 0) * texture * scale;
  const at = (x: number, y: number) => (Math.max(0, Math.min(height - 1, Math.round(y))) * width + Math.max(0, Math.min(width - 1, Math.round(x)))) * 4;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let sx = x, sy = y;
      const nx = x / width - 0.5, ny = y / height - 0.5;
      if (preset.glass) {
        const phase = (x % ribs) / ribs;
        sx += (Math.sin(phase * Math.PI) - 0.5) * ribs * preset.glass;
        sy += Math.sin(phase * Math.PI * 2) * ribs * 0.15 * preset.glass;
      }
      if (preset.waves || preset.family === "ripple") {
        const wave = preset.waves ?? 1;
        const r = Math.hypot(nx, ny);
        const a = Math.atan2(ny, nx) + wave * texture * 0.7 * Math.cos(r * 12);
        sx = (Math.cos(a) * r + 0.5) * width + Math.sin(y / (22 * texture * scale + 1)) * 6 * wave * scale;
        sy = (Math.sin(a) * r + 0.5) * height;
      }
      if (preset.family === "pixel") {
        const block = Math.max(4, Math.round(35 * texture * scale));
        sx = Math.floor(sx / block) * block + block / 2;
        sy = Math.floor(sy / block) * block + block / 2;
      }
      const source = at(sx, sy);
      const red = blurred[at(sx + chroma, sy)];
      const green = blurred[source + 1];
      const blue = blurred[at(sx - chroma, sy) + 2];
      let luma = applyContrast(luminance(red, green, blue), settings.contrast);
      if (preset.family === "light") luma = clamp01(luma + Math.sin(nx * 8 + ny * 5) * 0.18);
      if (preset.family === "mesh") luma = clamp01(luma + Math.sin(nx * 6) * Math.cos(ny * 5) * 0.12);
      if (preset.family === "dither") {
        const threshold = bayerThreshold(Math.floor(x / cell), Math.floor(y / cell));
        luma = Math.min(2, Math.floor(luma * 2 + threshold)) / 2;
      }
      const stop = Math.min(palette.length - 2, Math.floor(luma * (palette.length - 1)));
      const fraction = luma * (palette.length - 1) - stop;
      const grain = noise(x, y) * (preset.grain ?? 5) * texture;
      const ribShade = preset.glass ? 0.86 + 0.14 * Math.sin((x % ribs) / ribs * Math.PI) : 1;
      for (let c = 0; c < 3; c++) {
        const mapped = palette[stop][c] * (1 - fraction) + palette[stop + 1][c] * fraction;
        // A little source color preserves recognizable detail in photographic treatments.
        const color = (mapped * 0.85 + [red, green, blue][c] * 0.15) * ribShade + grain;
        data[i + c] = clampByte(original[i + c] * (1 - amount) + color * amount);
      }
      // Keep the source silhouette and transparency stable through every treatment.
      data[i + 3] = original[i + 3];
    }
  }
}

/** Redraws the grid as ASCII glyphs or halftone dots sampled from `image`. */
export function drawScreenTexture(context: CanvasRenderingContext2D, image: ImageData, preset: EffectPreset, texture: number) {
  const { width, height, data } = image;
  const scale = Math.min(width, height) / 700;
  const step = Math.max(3, Math.round((preset.family === "ascii" ? 8 : 7) * textureScale(texture) * scale));
  const paper = preset.family === "ascii" ? (preset.palette?.[0] ?? "#050810") : (preset.palette?.[2] ?? "#fffdf4");
  context.clearRect(0, 0, width, height);
  context.font = `${step}px monospace`;
  context.textBaseline = "top";
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (Math.min(height - 1, y + Math.floor(step / 2)) * width + Math.min(width - 1, x + Math.floor(step / 2))) * 4;
      if (!data[i + 3]) continue;
      const tone = luminance(data[i], data[i + 1], data[i + 2]);
      context.globalAlpha = data[i + 3] / 255;
      context.fillStyle = paper;
      context.fillRect(x, y, step, step);
      context.fillStyle = `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`;
      if (preset.family === "ascii") {
        context.fillText(asciiRamp[Math.min(asciiRamp.length - 1, Math.floor(tone * asciiRamp.length))], x, y);
      } else {
        context.beginPath();
        context.arc(x + step / 2, y + step / 2, step * (0.18 + (1 - tone) * 0.42), 0, Math.PI * 2);
        context.fill();
      }
    }
  }
  context.globalAlpha = 1;
}

/**
 * Applies a look at full strength to `pixels` and paints the result into `context`,
 * whose canvas must match the pixel grid. Callers blend partial strength themselves.
 */
export function renderLook(
  context: CanvasRenderingContext2D,
  pixels: ImageData,
  preset: EffectPreset,
  settings: LookSettings,
): void {
  if (preset.id === customDitherId) {
    ditherPixels(pixels, settings.algorithm, settings.contrast, settings.shadow, settings.highlight);
  } else {
    applyEffectPixels(pixels, preset, { ...settings, strength: 100 });
  }
  context.putImageData(pixels, 0, 0);
  if (hasScreenTexture(preset)) drawScreenTexture(context, pixels, preset, settings.texture);
}
