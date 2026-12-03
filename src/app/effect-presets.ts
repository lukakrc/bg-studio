export type EffectFamily = "original" | "dither" | "grain" | "glass" | "ascii" | "halftone" | "ripple" | "pixel" | "light" | "mesh";
export type EffectPreset = {
  id: string; name: string; family: EffectFamily; palette?: readonly string[];
  blur?: number; grain?: number; glass?: number; chroma?: number; waves?: number;
};
const preset = (name: string, family: EffectFamily, palette: string[], extra: Partial<EffectPreset> = {}): EffectPreset => ({
  id: name.toLowerCase().replaceAll(" ", "-"), name, family, palette, ...extra,
});
export const effectTargets = { preset: "effect.preset", strength: "effect.strength", texture: "effect.texture" } as const;
export const customDitherId = "custom-dither";
export const effectDefaults = { preset: customDitherId, strength: 100, texture: 50 } as const;
export const effectPresets: readonly EffectPreset[] = [
  { id: "original", name: "Original", family: "original" },
  { id: customDitherId, name: "Custom Dither", family: "dither" },
  preset("Ink Facet", "glass", ["#12091c", "#a100bf", "#ff40ef"], { glass: 1, blur: 3 }),
  preset("Undergrowth", "grain", ["#0b1516", "#536046", "#c2c5ad"], { blur: 9, grain: 18 }),
  preset("Pewter Fade", "grain", ["#1f3659", "#8da9d2", "#e97754"], { blur: 18, grain: 11 }),
  preset("Pewter Stock", "grain", ["#142619", "#637c3d", "#c5d4a6"], { blur: 14, grain: 22 }),
  preset("Violets", "glass", ["#100e64", "#273beb", "#b9d7f2"], { blur: 5, chroma: 5, grain: 10 }),
  preset("Bright Spark", "glass", ["#21113c", "#ff3013", "#ffbd79"], { glass: 1.3, blur: 3, grain: 12 }),
  preset("Soft Blend", "grain", ["#191751", "#6553bf", "#bfa7f0"], { blur: 22, grain: 12 }),
  preset("Purple Haze", "glass", ["#070511", "#5011bb", "#be8aff"], { glass: 1.6, blur: 3, grain: 12 }),
  preset("Spectrum Pane", "glass", ["#051c43", "#4f8499", "#f5f2d4"], { glass: 1.8, chroma: 4 }),
  preset("Candy Dither", "dither", ["#11111d", "#c5a0ca", "#fff74a"]),
  preset("Violet Static", "glass", ["#05020c", "#4212a0", "#a24aff"], { glass: 2, grain: 26 }),
  preset("Plasma Swirl", "ripple", ["#13051c", "#7a00b8", "#ff23ed"], { waves: 1.6, blur: 3, grain: 9 }),
  preset("Stone Glyph", "ascii", ["#16291b", "#899479", "#f8d3d9"], { blur: 4, grain: 8 }),
  preset("Arctic Tooth", "glass", ["#192a6b", "#6987c5", "#d1eafc"], { blur: 4, chroma: 2 }),
  preset("Shoreline Code", "ascii", ["#054c42", "#22bf9f", "#ecfff5"], { chroma: 3 }),
  preset("Pixel Iris", "ascii", ["#030911", "#1553b8", "#bdeddf"], { grain: 10 }),
  preset("Dandelion Signal", "ascii", ["#171a0c", "#8e8136", "#e3d8a6"], { grain: 14 }),
  preset("Prism Sweep", "light", ["#03040c", "#1e55ee", "#e2fff4"], { chroma: 7, grain: 14 }),
  preset("Breach", "dither", ["#101325", "#646988", "#c6c8cd"], { grain: 6 }),
  preset("Ink Drift", "grain", ["#070a0c", "#a5a5a0", "#fffdf7"], { blur: 11, grain: 5 }),
  preset("Violet Noise", "dither", ["#0d1023", "#7976c8", "#e1cbdc"], { waves: 0.9, glass: 0.2 }),
  preset("Twilight Press", "halftone", ["#020810", "#203d77", "#c2c3cd"], { grain: 9 }),
  preset("Slate Print", "halftone", ["#0b0c0c", "#858789", "#efefec"], { grain: 9 }),
  preset("Mauve Stock", "glass", ["#080811", "#b05ad4", "#fffccf"], { glass: 1.5, grain: 9 }),
  preset("Fuchsia Print", "halftone", ["#150e62", "#3a48dc", "#fff9ee"], { chroma: 5, blur: 3 }),
  preset("Twilight Frost", "ripple", ["#141447", "#7565c9", "#ff83cf"], { waves: 1.2, chroma: 4, grain: 8 }),
  preset("Arctic Dot", "halftone", ["#14313e", "#8fc3cf", "#f1fbfc"], { grain: 20, blur: 4 }),
  preset("Twilight Print", "halftone", ["#0a081e", "#514e9d", "#f0d6ef"], { grain: 8 }),
  preset("Orchid Grain", "grain", ["#111025", "#9764e4", "#fffbe2"], { blur: 8, grain: 23 }),
  preset("Graphite Fade", "grain", ["#1f321c", "#e0a18a", "#fff3e4"], { blur: 17, grain: 15 }),
  preset("Iris Frost", "glass", ["#04092d", "#1645de", "#83ffe8"], { chroma: 9, blur: 2, grain: 10 }),
  preset("Cosmic Shape", "dither", ["#01050e", "#184178", "#b5e3ff"]),
  preset("The Moon", "ascii", ["#02030b", "#68659c", "#f5e6ff"]),
  preset("Fuchsia Grid", "pixel", ["#ff400b", "#fb50b3", "#fff9ee"], { grain: 7 }),
  preset("Tidal Dusk", "ripple", ["#162363", "#7d8ee4", "#f1c3ff"], { waves: 0.8, chroma: 1 }),
  preset("Signal Glitch", "dither", ["#0b0a13", "#c18b65", "#ffffc8"], { chroma: 7, waves: 0.5, grain: 17 }),
  preset("Static Bloom", "dither", ["#020f1c", "#285680", "#8dd5ff"], { waves: 1, grain: 14 }),
  preset("Ripple Rise", "ripple", ["#f64f19", "#ffc8d5", "#e6ffff"], { waves: 1.3, grain: 20 }),
  preset("Butterfly Grain", "grain", ["#1f124f", "#e365ac", "#fff1ef"], { blur: 6, grain: 23 }),
  preset("Sunset Print", "halftone", ["#087986", "#ed788b", "#fff5d9"], { grain: 13 }),
  preset("Fluted Glass", "glass", ["#172c35", "#8caaa9", "#f1e9dc"], { glass: 1.2, grain: 10 }),
  preset("Caustic Pool", "ascii", ["#02090e", "#7ba6bc", "#f2fcff"], { waves: 0.7 }),
  preset("Holographic Sheen", "light", ["#593dca", "#f78bda", "#b3f4ff"], { waves: 1.5, chroma: 5 }),
  preset("Sakura Grid", "halftone", ["#550537", "#e62582", "#ff9dc9"]),
  preset("Aurora Mesh", "mesh", ["#174a4c", "#88b6de", "#dff5ff"], { blur: 20, grain: 9 }),
];
/** Resolves a stored look id, falling back to Custom Dither for unknown ids. */
export function getEffectPreset(id: string): EffectPreset {
  return effectPresets.find((item) => item.id === id) ?? effectPresets[1];
}

/** ASCII and halftone looks redraw the treated grid as glyphs or dots. */
export function hasScreenTexture(preset: EffectPreset): boolean {
  return preset.family === "ascii" || preset.family === "halftone";
}
