import { expect, test } from "./toolcraft-product-test";

test("browser: arrow keys switch the focused Look without opening its menu", async ({ page }) => {
  await page.goto("/");
  const look = page.locator('[data-toolcraft-control-target="effect.preset"]').getByRole("combobox");

  await expect(look).toContainText("Custom Dither");
  await look.focus();
  await page.keyboard.press("ArrowDown");
  await expect(look).toContainText("Ink Facet");
  await expect(look).toHaveAttribute("aria-expanded", "false");
  await expect(look).toBeFocused();

  await page.keyboard.press("ArrowUp");
  await expect(look).toContainText("Custom Dither");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(look).toContainText("Original");
  await expect(look).toHaveAttribute("aria-expanded", "false");

  await look.click();
  await expect(look).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await expect(look).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Enter");
  await expect(look).toContainText("Custom Dither");
});
