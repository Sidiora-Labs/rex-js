import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { actor } from "../core/actor.ts";
import { page } from "../core/page.ts";
import { createRegistry } from "../core/registry.ts";
import { buildManifest } from "../manifest/build.ts";
import { createRexApp } from "./app.tsx";
import { definePageModules, view, type PageModuleSet } from "./page.tsx";
import { RexProviders } from "./providers.ts";
import { AgentOutcome, Shell } from "./shell.tsx";

const home = page("home", {
  route: "/",
  render: "ssg",
  chrome: { title: "Home" },
  states: ["ready"],
});
const about = page("about", {
  route: "/about",
  render: "static",
  chrome: { title: "About", back: "home" },
  states: ["ready"],
});
const pages: readonly PageModuleSet[] = [
  definePageModules({ page: home, view: view(() => <p>Home body</p>), states: {} }),
  definePageModules({ page: about, view: view(() => <p>About body</p>), states: {} }),
];
const registry = createRegistry().register(home, about).freeze();
const manifest = buildManifest(registry, { app: "wallet" });

afterEach(cleanup);

function mount() {
  const memory = memoryLocation({ path: "/", record: true });
  const RexApp = createRexApp({
    registry,
    manifest,
    actor: actor({ id: "viewer" }),
    baseUrl: "http://rex.test",
  });
  render(
    <RexApp>
      <Router hook={memory.hook} searchHook={memory.searchHook}>
        <RexProviders>
          <Shell pages={pages} outcome={AgentOutcome} />
        </RexProviders>
      </Router>
    </RexApp>,
  );
  act(() => memory.navigate("/about"));
  expect(screen.getByText("About body")).toBeTruthy();
  return memory;
}

describe("a static page reached inside a running app", () => {
  it("opens search in place", async () => {
    const memory = mount();
    const trigger = document.querySelector("[data-rex-palette-trigger]");
    fireEvent.click(trigger as Element);
    expect(await screen.findByRole("dialog", { name: "Command palette" })).toBeTruthy();
    expect(memory.history.at(-1)).toBe("/about");
  });

  it("goes back inside the app", () => {
    const memory = mount();
    fireEvent.click(screen.getByRole("button", { name: "Back to Home" }));
    expect(memory.history.at(-1)).toBe("/");
  });
});
