import { expect, test } from "@playwright/test";
import { checkZeroJs, siteStops, waitForSidecar } from "./walk.ts";

const stops = siteStops();
const destinations = {
  about: "/",
  "api-doc": "/api",
  changelog: "/",
  doc: "/docs",
  error: "/errors",
  recipe: "/docs",
  standards: "/",
};

for (const [kind, destination] of Object.entries(destinations)) {
  test(`static search and return from ${kind}`, async ({ page }, info) => {
    const stop = stops.find((entry) => entry.page.id === kind && entry.page.render === "static");
    if (!stop) throw new Error(`No static page for ${kind}`);
    if (info.project.name === "phone") await page.setViewportSize({ width: 320, height: 844 });
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(stop.path);
    const original = page.url();
    await checkZeroJs(page);
    const search = page.locator("a[data-rex-palette-trigger][href]");
    await expect(search).toBeVisible();
    expect(scripts).toEqual([]);
    for (const action of ["click", "Control+k", "Meta+k"]) {
      if (action === "click") await search.click();
      else await page.keyboard.press(action);
      await expect(page.locator("[data-rex-palette] input")).toBeFocused();
      await expect(page).toHaveURL(new URL("/", original).href);
      await page.keyboard.press("Escape");
      await expect(page.locator("[data-rex-palette]")).toHaveCount(0);
      if (action === "click") {
        await page.reload();
        await waitForSidecar(page, "home");
        await expect(page.locator("[data-rex-palette]")).toHaveCount(0);
      }
      await page.goBack();
      await expect(page).toHaveURL(original);
      await expect(search).toBeVisible();
    }
    const back =
      kind === "error"
        ? page.getByRole("link", { name: "All error codes", exact: true })
        : page.locator(".rex-page-header").getByRole("link", { name: /^Back to / });
    await expect(back).toHaveAttribute("href", destination);
    await back.click();
    const path = destination === "/" ? "/" : `${destination}/`;
    await expect(page).toHaveURL(new URL(path, original).href);
  });
}
