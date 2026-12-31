import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createElement } from "react";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod/mini";
import { view } from "../client/page.tsx";
import { page } from "../core/page.ts";
import { createRegistry } from "../core/registry.ts";
import { buildManifest } from "../manifest/build.ts";
import { text } from "../schema/index.ts";
import { fillNonce } from "../server/adapters/static-cache.ts";
import { EMPTY_DOCUMENT_ASSETS, createRexRenderer, pageRenderMode } from "../server/ssr.ts";
import { prerenderPages } from "./prerender.ts";

const home = page("home", {
  route: "/",
  render: "ssg",
  chrome: { title: "Home", back: "about" },
});
const about = page("about", {
  route: "/about",
  render: "static",
  chrome: { title: "About", back: "home" },
});
const params = z.object({ slug: text() });
const paths = () => [{ slug: "a b" }];
const guide = page("guide", {
  route: "/guide/:slug",
  render: "ssg",
  chrome: { title: "Guide" },
  params,
  paths,
});
const chapter = page("chapter", {
  route: "/chapter/:slug",
  render: "static",
  chrome: { title: "Chapter", back: "guide" },
  params,
  paths,
});

async function render(clientDir: string, head = "") {
  const registry = createRegistry().register(about, chapter, guide, home).freeze();
  const states = {
    Loading: () => null,
    Empty: () => null,
    Stale: () => null,
    Partial: () => null,
    Offline: () => null,
    PermissionDenied: () => null,
    RecoverableError: () => null,
    TerminalError: () => null,
  };
  await prerenderPages(
    {
      bundle: {
        registry,
        manifest: buildManifest(registry, { app: "navigation" }),
        pages: registry.pages.map((declared) => ({
          page: declared,
          view: view(() => createElement("p", null, declared.id)),
          states,
          regions: {},
          overlays: {},
        })),
      },
      ssr: { createRexRenderer, pageRenderMode },
      assets: { ...EMPTY_DOCUMENT_ASSETS, scripts: ["/entry.js"], head },
    },
    { clientDir },
  );
}

describe("prerendered shell navigation", () => {
  const dir = mkdtempSync(join(tmpdir(), "rex-navigation-"));
  const html = (path: string) => readFileSync(join(dir, path, "index.html"), "utf8");
  beforeAll(() => render(dir));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("links to a hydrated destination even when the first navigation page is static", () => {
    const source = html("about");
    expect(source).toMatch(
      /<a\b(?=[^>]*data-rex-palette-trigger="palette")[^>]*href="\/#rex-palette=1"/,
    );
    expect(source).not.toMatch(/<script\b(?![^>]*type="application\/rex\+json")/);
    expect(source).not.toMatch(/modulepreload|data-rex-ssr/);
  });

  it("links Back to the declared page, carrying and escaping accepted route params", () => {
    expect(html("about")).toMatch(/<a\b(?=[^>]*data-rex-nav="home")[^>]*href="\/"[^>]*>Back to /);
    expect(html("chapter/a b")).toMatch(
      /<a\b(?=[^>]*data-rex-nav="guide")[^>]*href="\/guide\/a%20b"[^>]*>Back to /,
    );
  });

  it("keeps both controls as buttons when the page hydrates", () => {
    expect(html("")).toMatch(/<button\b[^>]*data-rex-palette-trigger="palette"/);
    expect(html("")).toMatch(/<button\b[^>]*data-rex-nav="about"/);
  });

  it("gives an authored inline shortcut the request nonce on static pages", async () => {
    await render(join(dir, "custom"), "<script data-shortcut>listen()</script>");
    expect(fillNonce(html("custom/about"), "request")).toContain(
      '<script data-shortcut nonce="request">listen()</script>',
    );
  });
});
