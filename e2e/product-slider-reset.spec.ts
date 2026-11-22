import { expect, test } from "./toolcraft-product-test";

test("browser: clicking an Effects value restores its default", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-toolcraft-control-target="effect.preset"]').getByRole("combobox").press("ArrowDown");

  for (const [target, defaultValue] of [
    ["effect.strength", "100%"],
    ["effect.texture", "50%"],
    ["dither.contrast", "100%"],
  ]) {
    const control = page.locator(`[data-toolcraft-control-target="${target}"]`);
    const value = control.getByRole("button", { name: /^Edit / });
    await control.getByRole("slider").press("Home");
    await expect(value).not.toHaveText(defaultValue);
    await value.click();
    await expect(value).toHaveText(defaultValue);
    await expect(control.getByRole("textbox")).toHaveCount(0);
  }

  const contrast = page.locator('[data-toolcraft-control-target="dither.contrast"]');
  await contrast.getByRole("button", { name: /^Edit / }).press("Enter");
  await expect(contrast.getByRole("textbox")).toBeFocused();
});
