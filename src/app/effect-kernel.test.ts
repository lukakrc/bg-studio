import { describe, expect, it } from "vitest";
import { applyEffectPixels } from "./effect-kernel";
import { effectPresets } from "./effect-presets";

function image() {
  const width = 48, height = 40;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    data.set([x * 5, y * 6, (x + y) * 2, x < 4 ? 0 : 255], i);
  }
  return { width, height, data } as ImageData;
}
describe("reference image treatments", () => {
  it("preserves original pixels and makes zero strength an exact bypass", () => {
    const source = image();
    const original = source.data.slice();
    applyEffectPixels(source, effectPresets[0], { strength: 100, texture: 50, contrast: 100 });
    expect(source.data).toEqual(original);
    applyEffectPixels(source, effectPresets[2], { strength: 0, texture: 50, contrast: 100 });
    expect(source.data).toEqual(original);
  });
  it("renders all 45 looks deterministically while preserving source alpha", () => {
    expect(effectPresets).toHaveLength(47);
    for (const preset of effectPresets.slice(2)) {
      const a = image(), b = image();
      const source = a.data.slice();
      applyEffectPixels(a, preset, { strength: 100, texture: 50, contrast: 100 });
      applyEffectPixels(b, preset, { strength: 100, texture: 50, contrast: 100 });
      expect(a.data, preset.name).toEqual(b.data);
      expect(a.data, preset.name).not.toEqual(source);
      for (let i = 3; i < a.data.length; i += 4) expect(a.data[i]).toBe(source[i]);
    }
  });
  it("texture scale changes the material and contrast separates tones", () => {
    for (const preset of effectPresets.slice(2)) {
      const a = image(), b = image(), c = image();
      applyEffectPixels(a, preset, { strength: 100, texture: 0, contrast: 100 });
      applyEffectPixels(b, preset, { strength: 100, texture: 100, contrast: 100 });
      applyEffectPixels(c, preset, { strength: 100, texture: 0, contrast: 180 });
      expect(a.data, preset.name).not.toEqual(b.data);
      expect(a.data, preset.name).not.toEqual(c.data);
    }
  });
});
