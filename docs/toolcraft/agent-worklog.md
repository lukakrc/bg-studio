# Dither Studio worklog

## Status

Mode: product

Verification tier: Tier 4
Reason: First delivery of an image-upload editor with a shared preview and export renderer.
Run: Production build, browser upload and visual output checks, image export, and the Toolcraft delivery gate.
Skip: Measured performance, which requires a separate request.

## Decision Trail

### Dither Studio first delivery

- Request: Build a design tool using Toolcraft that uploads images and applies dithering with simple customizations.
- Task type: App assembly, controls, media, raster renderer, and image export.
- Source/reference checked: Toolcraft's site, official starter and component docs.
- Reference inputs: None.
- Docs/contracts read: Runtime boundaries, schema, controls, media, renderer, performance, and export routes.
- Interaction ownership: Toolcraft's panel handles image selection, transforms, effect controls, and export. The canvas is for preview and navigation.
- View interaction: Non-spatial 2D raster editing.
- Decision: Use the generated Toolcraft workspace with a single local image and a two-color dither. Pattern, pixel size, contrast, and palette have native Toolcraft controls.
- State/output mapping: Sample the transformed source onto a bounded grid, quantize its luminance using the selected pattern, and scale the resulting cells without smoothing. Preview and image export share the grid and placement. The raster grid is bounded to 1024 cells per edge and is memoized for matching settings. Canvas backing tracks the selected render scale up to the preview allocation limit. First upload fits the preview beside the controls when the viewport has not been moved.
- Alternatives rejected: Layer and timeline editing would add unrelated complexity. Canvas 2D supports the sequential error diffusion used by two of the patterns.
- Performance intent: ordinary-product-work
- Verification: Production build and code-health check passed. Focused Chrome checks verified upload, pattern changes, pixel size, contrast, palette, rotation and flip, persisted output after reload, and decoded 2K PNG and 4K JPG exports. The protected delivery gate did not pass catalog collection because full product acceptance coverage is incomplete.
- Risks: Very large artboards use a bounded effect grid. Image decode depends on browser format support.
