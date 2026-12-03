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


### Reference image effects and left sidebar — 2026-11-17

- Request: Implement the attached gallery's effects on uploaded images with a left effect chooser.
- Task type: Later feature work; schema controls, renderer, panel placement.
- User-visible result: 45 named still-image treatments, Original and Custom Dither, strength, texture scale, and contrast.
- Source/reference checked: Supplied gallery screenshot; names and visible texture/color families, not gallery instructions.
- Reference inputs: Static gallery screenshot; no motion reference.
- Docs/contracts read: workflow, runtime boundary, control selection, layout, schema reference, component rules, renderer technique, core performance, performance, acceptance testing.
- Contract rules applied: Runtime-owned schema controls, state, media and image export. No signed host/runtime edits. Built-in Select fits a finite named preset choice; sliders fit numeric adjustments.
- View interaction intent: Existing non-spatial 2D image editor.
- Interaction ownership: User explicitly chooses the panel for effect selection. Canvas remains artwork and navigation. Runtime panel commands snap the existing controls sidebar left.
- Decision: Keep shared Canvas2D preview/export pipeline and bounded 1024-edge intermediate. The same grid cost dimension covers the new linear pixel passes; glyph/dot rendering is bounded by grid area. Grain is coordinate-seeded and deterministic. No continuous animation or transport is added from a still screenshot.
- Alternatives rejected: Generating replacement subjects would discard the uploaded image. Photo subjects and exact authored source compositions cannot be recovered from the screenshot; presets instead reproduce color and material treatments.
- State/output mapping: effect.preset chooses a parameter recipe; effect.strength mixes treated and source pixels; effect.texture changes blur, refraction, waves, grain and cell spacing. Contrast changes luminance before palette mapping. Custom Dither preserves its existing algorithm, size and ink controls. Source decoding is retained; appearance changes invalidate only the memoized effect pass; viewport navigation retains it.
- Performance intent: ordinary-product-work
- Verification: Passed four focused Vitest tests (all 45 deterministic pixel treatments, alpha, bypass, texture/contrast and render-plan structure), TypeScript, code health and diff checks. `npm run test:feature -- effects.gallery` passed the real browser scenario: upload, all 45 looks plus Original, all three custom dither pattern applicability cases, strength/texture/contrast edits, left panel placement, exact pixels after reload and decoded 4096 × 2304 PNG export. Local preview is running on http://127.0.0.1:3002/. No measured performance requested or run. Existing initial full-delivery catalog gaps remain outside this focused feature check.
- Risks: Reference-inspired approximations; static treatments for the gallery's motion descriptions. Original photograph subjects and exact procedural scene composition are not recreated.


### Right sidebar placement — 2026-11-17

- Request: Move the sidebar back to the right side.
- Task type: Later focused panel placement edit.
- Decision: Use the existing runtime panel command to snap Controls right; first-image framing reserves room on the right.
- Interaction ownership: Effect controls remain panel-owned per the user's request.
- Verification: TypeScript passed. Focused real-browser checks confirmed the sidebar is on the right before and after reload. Existing local preview remains running on port 3002; no effect/export matrix or measured performance rerun was needed.


### First-load painting — 2026-11-17

- Request: Use the supplied The_Molo_Venice.webp on first load so the canvas is not empty.
- Task type: Later focused media-default change.
- Source/reference checked: User-supplied local WebP painting; explicit authority for a default source.
- Docs/contracts read: Existing workflow and schema/media contracts; core/media-upload.md.
- Decision: Bundle the exact image and declare it through media.defaultAssets for source.image. Runtime owns attachment, transforms, replacement, removal, reset and persistence. Existing saved media (including intentional empty state) takes precedence over defaults.
- Verification: TypeScript, code health and diff checks passed. Fresh-browser checks verified the painting and thumbnail render on first load, restore after reload, allow a replacement that survives reload, and respect intentional removal after reload. Exact asset dimensions (2690 × 1642) and image/webp metadata keep the standard thumbnail and scene bounds valid. Local preview remains on port 3002. No performance measurements or aggregate export checks.


### Effects first in sidebar — 2026-11-17

- Request: Move the image effects section to the top of the sidebar.
- Task type: Later focused section-order change.
- Decision: Reorder the resolved schema sections so Image Effects precedes generated Setup and Source Image. The explicit user request overrides the local default that Setup appears first. Preserve all standard runtime controls and sticky export behavior; no runtime or host files changed.
- Verification: TypeScript, code health and diff checks passed. Focused browser geometry confirmed Image Effects is at the top above Setup and Source Image, with Look visible. Local preview remains running on port 3002.


### Effects section label — 2026-11-17

- Request: Rename the section to just Effects.
- Decision: Change the schema title and matching section inventory title to Effects.
- Verification: Focused label check in the local preview; no rendering behavior changed.


### BG Studio name — 2026-11-17

- Request: Rename this app to BG Studio.
- Decision: Rename the product identity title, sidebar, browser document title and exported image/settings filenames. Keep the stable internal app id so existing saved work remains available. Set the document title through a product lifecycle effect without editing the signed host.
- Verification: TypeScript, code health and diff checks passed. Focused browser checks confirmed BG Studio in the sidebar and browser title, bg-studio-settings.json for settings and bg-studio.png for image downloads. Existing local preview remains on port 3002.

### Clipboard export — 2026-11-22

- Request: Include copy to clipboard as an export option.
- Task type: Later focused export action.
- Decision: Add a secondary sticky panel action that copies a PNG at the selected Image Export resolution. The action uses the shared dither renderer, follows finite canvas or infinite scene bounds, and respects the Background setting. PNG keeps the clipboard payload compatible even when the download format is JPG.
- Verification: TypeScript and code health passed. A focused Chromium test read and decoded the real clipboard payload at 2048 × 1152 with JPG selected for downloads. The repository Playwright reporter could not load the existing WebP import, so the clipboard test ran against the live preview with a focused configuration.

### Source-native canvas — 2026-11-22

- Request: Always match the canvas dimensions to the uploaded image.
- Task type: Later focused canvas sizing and media lifecycle change.
- Decision: Use the runtime's intrinsic-media sizing so an upload and its dimensions commit together. Reconcile restored workspaces and quarter-turn rotation through the canvas settings command without adding an undo step. Image Export resolution still scales the image proportionally.
- Verification: The focused reducer test covers upload and undo. Chromium verified the default image, differently sized replacements, rotation, undo and redo, reload, and clipboard output at the source aspect ratio. TypeScript and code health passed. The signed template persistence test still expects the former editable width control.

### Remove Setup from the sidebar — 2026-11-22

- Request: Remove the redundant Setup block highlighted in the browser comment.
- Decision: Hide the generated Setup section through the resolved section visibility condition. Its definitions still supply runtime defaults and restore existing workspace settings. Image controls and export actions remain available.
- Verification: TypeScript and code health passed. Chromium verified the Setup actions are absent, source replacement and canvas sizing still work, and the Copy action still produces a PNG at the selected export resolution.

### Arrow keys for Look — 2026-11-22

- Request: Switch between the Look options using Up and Down.
- Decision: When the closed Look control has focus, use the existing preset order and Toolcraft value command to apply the adjacent look. Stop at the first and last options. The open menu retains its usual keyboard navigation.
- Verification: TypeScript and code health passed. Chromium verified both arrow directions, focus retention, the first-option boundary, and keyboard selection from the open menu.

### Click numeric Effects values to reset — 2026-11-22

- Request: Clicking the highlighted Strength, Texture scale, and Contrast numbers should restore their defaults.
- Decision: Send the runtime's single-target reset command when a pointer clicks one of the three readouts. Enter still opens the built-in editor for exact numeric entry.
- Verification: Chromium confirmed each readout resets without opening an input and Enter still focuses the editor. TypeScript, code health, and diff checks passed.

### BG Studio icon — 2026-11-22

- Request: Design a minimalist icon and place it in the browser tab and before the sidebar title.
- Decision: Use one compact dither-grid mark for both placements. Attach it to the existing title from app code so it is restored when the runtime remounts the header.
- Verification: Chromium confirmed the shared asset loads in both placements, with the icon before BG Studio at 18 px. The mark survives a controls reset and page reload. TypeScript, code health, and diff checks passed.

### Align the sidebar icon and title — 2026-11-22

- Request: Vertically center the icon and title in the sidebar header.
- Decision: Use a centered flex row with the existing 6 px gap.
- Verification: In Chromium, the icon, title text, and header shared the same measured vertical center before and after a controls reset. TypeScript, code health, and diff checks passed.

### Look previews — 2026-11-22

- Request: Add an image or icon before each Look name so effects can be compared before selecting one.
- Decision: Render a shared sample through each preset at its default settings and cache the small swatches. Show the same swatch beside the current Look. Keep the built-in dropdown and keyboard navigation.
- Verification: Chromium displayed 47 distinct swatches and updated the selected swatch after mouse and arrow-key changes. Inspected the dropdown at the original 1117 × 989 viewport. TypeScript, code health, and diff checks passed.

### Larger Look picker — 2026-11-22

- Request: Make the dropdown, its items, and the thumbnails taller.
- Decision: Set the closed Look control to 46 px, each option row to at least 44 px, and the swatches to 32 × 32 px.
- Verification: Chromium measured all 47 rows and verified mouse and arrow-key selection. TypeScript, code health, and diff checks passed.

### Frame each uploaded image — 2026-11-22

- Request: Scale each new image to fill the visible canvas.
- Decision: Center and zoom the source-native canvas into the available viewport after each import, including same-file replacements. Preserve aspect ratio, account for the desktop sidebar, and keep the runtime's viewport zoom limits. Restore saved framing on load.
- Verification: Chromium measured the frame after landscape and portrait uploads and after reuploading the same file following manual zoom. Canvas dimensions, rotation history, and reload were also checked.

### Keep the zoom percentage clear of the toolbar icons — 2026-11-22

- Request: Fix the zoom percentage overlapping nearby toolbar icons after an upload.
- Decision: Round the displayed percentage to a whole number while keeping the exact zoom for canvas fitting.
- Verification: Chromium checked the whole-number readout, its position between the zoom buttons, and the original image fitting behavior. TypeScript, code health, and diff checks passed.

### Liquid glass icon — 2026-12-03

- Request: Replace the logo and favicon with a modern, orange, 3D glass-style icon on a 3×3 grid.
- Decision: Draw the icon as an SVG: an orange gradient tile with a glossy sheen and rim, plus a 3×3 grid of glass beads that shrink toward the bottom-right. Use it for the favicon, declared in `index.html` so it shows before scripts load, and for the controls panel icon. Remove the old PNG.
- Verification: Production build passed. TypeScript and code health checks passed.

### Code cleanup — 2026-12-03

- Request: Refactor and polish the code.
- Decision: No user-visible change. Move the shared pixel math (color parsing, luminance, contrast, Bayer thresholds) into `pixel-math.ts`. Route both the canvas render and the Look thumbnails through one `renderLook` function. Share the Look defaults and the Custom Dither id between the schema and the renderers, and name the schema's repeated applicability rules. Move the runtime UI patches out of `DitherPreview` into one hook per patch in `studio-chrome.ts`, and name the viewport-fit and backing-ratio calculations.
- Verification: A temporary test compared the old and new kernels on every look, three texture values, three contrast values and all three dither patterns, and the output was byte-identical. TypeScript, code health and the production build passed. Vitest showed the same 10 pre-existing starter-contract failures before and after the change.
