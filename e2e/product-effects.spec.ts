import { expect, test } from "./toolcraft-product-test";
import { effectPresets } from "../src/app/effect-presets";
import { createToolcraftBrowserProofSession } from "./browser-proof-session";
import { expectToolcraftProductObservableToChange } from "./product-observable-helpers";

import { appSchema } from "../src/app/app-schema";
import { appControlSectionInventory } from "../src/app/app-acceptance-data";
import { getToolcraftControlApplicabilityCases, getToolcraftApplicabilityRequirementId } from "../src/app/app-acceptance";
import { expectToolcraftControlApplicabilityState } from "./browser-control-applicability-evidence";

const fixture = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><defs><linearGradient id="g"><stop stop-color="#182e65"/><stop offset=".5" stop-color="#d77b91"/><stop offset="1" stop-color="#fff2b7"/></linearGradient></defs><rect width="640" height="480" fill="url(#g)"/><circle cx="280" cy="220" r="150" fill="#eecdb8"/><path d="M80 480 Q100 300 280 300 Q450 260 550 480" fill="#253443"/><circle cx="240" cy="200" r="20" fill="#223b53"/><circle cx="335" cy="200" r="20" fill="#223b53"/><path d="M230 270 Q285 310 340 265" fill="none" stroke="#8e435b" stroke-width="12"/></svg>`;

test("browser: all reference effects change uploaded image pixels in the right sidebar", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  const session = await createToolcraftBrowserProofSession(page);
  await page.locator('input[type="file"]').first().setInputFiles({name: "portrait.svg", mimeType: "image/svg+xml", buffer: Buffer.from(fixture)});
  const canvas = page.locator("canvas[data-toolcraft-product-output]");
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3])).toBeGreaterThan(0);
  await page.waitForTimeout(700);
  const heading = await page.getByText("BG Studio", { exact: true }).boundingBox();
  expect(heading!.x).toBeGreaterThan(900);
  const choose = async (name: string) => {
    await page.locator('[data-toolcraft-control-target="effect.preset"]').getByRole("combobox").click();
    await expect(page.locator('[role="option"]').filter({ hasText: new RegExp("^" + name + "$") })).toBeVisible();
    await page.locator('[role="option"]').filter({ hasText: new RegExp("^" + name + "$") }).click();
  };
  for (const preset of effectPresets.filter((item) => item.id !== "custom-dither")) {
    await expectToolcraftProductObservableToChange(session,
      session.controlAction("effect.preset", async () => choose(preset.name)),
      { requirementId: "effects.gallery", selector: "canvas[data-toolcraft-product-output]" });
  }
  const cases = getToolcraftControlApplicabilityCases({ schema: appSchema, sectionInventory: appControlSectionInventory, target: "effect.preset" });
  for (const branch of cases) {
    await choose("Custom Dither");
    await expectToolcraftControlApplicabilityState(session,
      session.controlAction(branch.selectorTarget, async (control) => {
        await control.getByRole("combobox").click();
        await page.locator('[role="option"]').filter({ hasText: branch.selectorOptionLabel! }).click();
      }), branch, { baseRequirementId: "effects.gallery" });
    await expectToolcraftProductObservableToChange(session,
      session.controlAction("effect.preset", async () => choose("Ink Facet")),
      { requirementId: getToolcraftApplicabilityRequirementId("effects.gallery", branch), selector: "canvas[data-toolcraft-product-output]" });
  }
  await choose("Fluted Glass");
  const hash = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  for (const target of ["effect.strength", "effect.texture", "dither.contrast"]) {
    const control = page.locator(`[data-toolcraft-control-target="${target}"]`);
    const before = await hash();
    const thumb = control.getByRole("slider");
    await thumb.focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await expect.poll(hash).not.toBe(before);
  }
  // Restore practical settings before checking persistence and export.
  for (const [target, value] of [["effect.strength", "100"], ["effect.texture", "50"], ["dither.contrast", "100"]]) {
    const control = page.locator(`[data-toolcraft-control-target="${target}"]`);
    await control.getByRole("button", { name: /^Edit / }).press("Enter");
    await control.getByRole("textbox").fill(value);
    await control.getByRole("textbox").press("Enter");
  }
  // Return to a recognizable material before checking persistence and export.
  await choose("Candy Dither");
  await page.waitForTimeout(500);
  await page.screenshot({path: ".toolcraft/browser-artifacts/effects-browser.png"});
  const beforeReload = await hash();
  await page.waitForTimeout(800);
  await page.reload();
  await expect.poll(hash).toBe(beforeReload);
  await expect(page.locator('[data-toolcraft-control-target="effect.preset"]')).toContainText("Candy Dither");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", {name: "Export PNG", exact: true}).click();
  const download = await downloadPromise;
  const path = await download.path();
  expect(path).toBeTruthy();
  const { readFile } = await import("node:fs/promises");
  const bytes = await readFile(path!);
  const decoded = await page.evaluate(async (base64) => {
    const blob = await (await fetch("data:image/png;base64," + base64)).blob();
    const bitmap = await createImageBitmap(blob);
    const c = document.createElement("canvas"); c.width = bitmap.width; c.height = bitmap.height;
    const ctx = c.getContext("2d")!; ctx.drawImage(bitmap, 0, 0);
    const p = ctx.getImageData(c.width / 2, c.height / 2, 1, 1).data;
    return { width: bitmap.width, height: bitmap.height, alpha: p[3] };
  }, bytes.toString("base64"));
  expect(decoded.width).toBe(4096);
  expect(decoded.height).toBe(3072);
  expect(decoded.alpha).toBeGreaterThan(0);
});
