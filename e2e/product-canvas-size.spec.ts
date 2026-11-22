import { expect, test } from "./toolcraft-product-test";

test("browser: canvas follows the source image dimensions", async ({ page }) => {
  await page.goto("/");
  const canvas = page.locator("[data-toolcraft-editable-canvas]");
  const expectSize = async (width: number, height: number) => {
    await expect(canvas).toHaveCSS("width", width + "px");
    await expect(canvas).toHaveCSS("height", height + "px");
  };
  const expectFramed = async (width: number, height: number) => {
    await expect.poll(() => canvas.evaluate((element, dimensions) => {
      const viewport = element.closest('[data-slot="toolcraft-runtime-canvas"]')!;
      const panel = document.querySelector('[data-panel-type="controls"]')!;
      const panelSpace = viewport.clientWidth >= 760 ? panel.getBoundingClientRect().width + 12 : 0;
      const scale = Math.min(
        (viewport.clientWidth - panelSpace - 64) / dimensions.width,
        (viewport.clientHeight - 100) / dimensions.height,
      );
      const box = element.getBoundingClientRect();
      const viewportBox = viewport.getBoundingClientRect();
      const centerX = viewportBox.left + (viewportBox.width - panelSpace) / 2;
      const centerY = viewportBox.top + viewportBox.height / 2;
      return Math.max(
        Math.abs(box.width - dimensions.width * scale),
        Math.abs(box.height - dimensions.height * scale),
        Math.abs(box.left + box.width / 2 - centerX),
        Math.abs(box.top + box.height / 2 - centerY),
      );
    }, { width, height })).toBeLessThan(1);
  };
  const upload = async (width: number, height: number) => {
    await page.locator('input[type="file"]').first().setInputFiles({
      name: `image-${width}x${height}.svg`,
      mimeType: "image/svg+xml",
      buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="orange"/></svg>`),
    });
    await expectSize(width, height);
    await expectFramed(width, height);
  };

  await expectSize(2690, 1642);
  await upload(640, 360);
  const toolbar = page.locator('[data-toolcraft-inspect-toolbar="true"]');
  await expect(toolbar.locator("span[data-panel-drag-ignore]")).toHaveText(/^\d+%$/);
  const zoomBox = await toolbar.locator("span[data-panel-drag-ignore]").boundingBox();
  const zoomOutBox = await toolbar.getByRole("button", { name: "Zoom out" }).boundingBox();
  const zoomInBox = await toolbar.getByRole("button", { name: "Zoom in" }).boundingBox();
  expect(zoomBox!.x).toBeGreaterThanOrEqual(zoomOutBox!.x + zoomOutBox!.width);
  expect(zoomBox!.x + zoomBox!.width).toBeLessThanOrEqual(zoomInBox!.x);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await upload(640, 360);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await upload(310, 520);
  await page.getByRole("button", { name: "90° Right" }).click();
  await expectSize(520, 310);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expectSize(310, 520);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expectSize(520, 310);
  await page.reload();
  await expectSize(520, 310);
  await expect(page.getByRole("img", { name: "Effect preview of image-310x520.svg" })).toBeVisible();
  await expect(page.locator('[data-toolcraft-control-target="canvas.size.width"]')).toHaveCount(0);
  await expect(page.locator('[data-toolcraft-control-target="canvas.infinity"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Export Settings", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Import Settings", exact: true })).toHaveCount(0);
  await expect(page.locator('input[type="file"]').first()).toBeAttached();
  await expect(page.getByRole("button", { name: "Export PNG", exact: true })).toBeVisible();
});
