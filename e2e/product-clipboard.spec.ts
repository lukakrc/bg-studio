import { expect, test } from "./toolcraft-product-test";

test("browser: copies the rendered image as a PNG at the selected resolution", async ({ page }) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const copy = page.getByRole("button", { name: "Copy", exact: true });

  const canvas = page.locator("canvas[data-toolcraft-product-output]");
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) =>
    element.getContext("2d")!.getImageData(element.width / 2, element.height / 2, 1, 1).data[3],
  )).toBeGreaterThan(0);

  await page.locator('[data-toolcraft-control-target="export.image.format"]').getByRole("combobox").click();
  await page.locator('[role="option"]').filter({ hasText: /^JPG$/ }).click();
  await page.locator('[data-toolcraft-control-target="export.image.resolution"]').getByRole("combobox").click();
  await page.locator('[role="option"]').filter({ hasText: /^2K$/ }).click();
  await copy.click();

  await expect.poll(() => page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const png = items.find((item) => item.types.includes("image/png"));
    if (!png) return null;
    const bitmap = await createImageBitmap(await png.getType("image/png"));
    const output = new OffscreenCanvas(bitmap.width, bitmap.height);
    const drawing = output.getContext("2d")!;
    drawing.drawImage(bitmap, 0, 0);
    bitmap.close();
    const alpha = drawing.getImageData(output.width / 2, output.height / 2, 1, 1).data[3];
    return { width: output.width, height: output.height, opaque: alpha === 255 };
  })).toEqual({ width: 2048, height: 1250, opaque: true });
});
