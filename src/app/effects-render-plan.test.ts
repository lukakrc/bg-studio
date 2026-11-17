import { expect, it } from "vitest";
import { assessToolcraftRenderPlan } from "@/toolcraft/runtime";
import { appPerformance } from "./app-performance";
import { appSchema } from "./app-schema";

it("keeps the extended image treatment pipeline structurally valid", () => {
  expect(assessToolcraftRenderPlan(appSchema, appPerformance).errors).toEqual([]);
});
