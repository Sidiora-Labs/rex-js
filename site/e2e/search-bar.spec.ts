import { expect, test } from "@playwright/test";
import { checkZeroJs, siteStops, waitForSidecar } from "./walk.ts";

const destinations = ["home", "docs", "errors", "api", "standards", "changelog", "about"];
const kinds = [...destinations, "doc", "recipe", "error", "api-doc"];
const stops = siteStops();

for (const kind of kinds) {
  const stop = stops.find(
    ({ page, path }) => page.id === kind && (kind !== "doc" || path === "/docs/development"),
  );
  if (!stop) throw new Error(`Missing site page for ${kind}`);
  const isStatic = stop.page.render === "static";

  for (const width of [320, 1440]) {
    test.describe(`${stop.path} at ${width}`, () => {
      test.use({
        viewport: { width, height: width === 320 ? 844 : 900 },
        hasTouch: width === 320,
        isMobile: width === 320,
      });

      if (width === 320) {
        test("all seven links fit in the dock", async ({ page }, info) => {
          await page.goto(stop.path);
          await waitForSidecar(page, kind, { mirror: !isStatic });
          const dock = page.locator("[data-site-dock]");
          await expect(dock).toBeVisible();
          await page.evaluate(() => document.fonts.ready.then(() => true));
          const layout = await dock.evaluate((root) => {
            const rect = (element: Element) => {
              const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
              return { left, top, right, bottom, width, height };
            };
            const links = [...root.querySelectorAll("a[data-rex-nav]")].map((link) => {
              const label = link.querySelector("span");
              if (!label) throw new Error("Missing label");
              return { text: label.textContent, target: rect(link), label: rect(label) };
            });
            return { links, overflow: root.scrollWidth - root.clientWidth, dock: rect(root) };
          });
          await info.attach("dock.json", {
            body: JSON.stringify(layout),
            contentType: "application/json",
          });
          expect(layout.links.map(({ text }) => text)).toEqual([
            "Home",
            "Docs",
            "Errors",
            "API",
            "Standards",
            "Changelog",
            "About",
          ]);
          expect(layout.overflow).toBe(0);
          expect(layout.dock.left).toBeGreaterThanOrEqual(0);
          expect(layout.dock.right).toBeLessThanOrEqual(width);
          expect(layout.dock.bottom).toBeLessThanOrEqual(844);
          for (const { text, target, label } of layout.links) {
            expect(target.left).toBeGreaterThanOrEqual(layout.dock.left);
            expect(target.right).toBeLessThanOrEqual(layout.dock.right);
            expect(target.top).toBeGreaterThanOrEqual(Math.max(0, layout.dock.top));
            expect(target.bottom).toBeLessThanOrEqual(layout.dock.bottom);
            expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(44);
            expect(Math.min(label.width, label.height)).toBeGreaterThan(0);
            expect(label.left).toBeGreaterThanOrEqual(target.left);
            expect(label.right).toBeLessThanOrEqual(target.right);
            expect(label.top).toBeGreaterThanOrEqual(target.top);
            expect(label.bottom).toBeLessThanOrEqual(target.bottom);
            for (const other of layout.links) {
              if (text === other.text) continue;
              const b = other.target;
              expect(
                target.right < b.left ||
                  target.left > b.right ||
                  target.bottom < b.top ||
                  target.top > b.bottom,
                `${text} touches ${other.text}`,
              ).toBe(true);
            }
          }
        });
      }

      for (const action of ["click", "Control+k", "Meta+k"]) {
        test(`opens the page list with ${action}`, async ({ page }) => {
          let scripts = 0;
          page.on("request", (request) => {
            if (request.resourceType() === "script") scripts++;
          });
          await page.goto(stop.path);
          await waitForSidecar(page, kind, { mirror: !isStatic });
          const original = page.url();
          const trigger = page.locator("[data-rex-palette-trigger]");
          await expect(trigger).toBeVisible();
          if (isStatic) {
            await checkZeroJs(page);
            expect(scripts).toBe(0);
          }
          if (action !== "click") await page.keyboard.press(action);
          else if (width === 320) await trigger.tap();
          else await trigger.click();
          const palette = page.locator("[data-rex-palette]");
          await expect(palette.locator("input")).toBeFocused();
          await expect(page).toHaveURL(isStatic ? new URL("/", original).href : original);
          const entries = palette.locator("[data-rex-palette-page]");
          await expect(entries).toHaveCount(destinations.length);
          for (const id of destinations) {
            await expect(palette.locator(`[data-rex-palette-page="${id}"]`)).toBeVisible();
          }
          await page.keyboard.press("Escape");
          await expect(palette).toHaveCount(0);
        });
      }
    });
  }
}
