import { useId } from "react";
import { useManifest, useRegistry } from "../context.ts";
import { useText } from "../i18n/context.ts";
import { backParams, useNav } from "../nav.ts";
import { useShellComponent } from "./components.ts";
import type { ShellSlotProps } from "./slots.ts";

export const NOT_FOUND_TITLE = "Page not found";

export function HeaderSlot({ active, resolution, staticPage }: ShellSlotProps) {
  const manifest = useManifest();
  const registry = useRegistry();
  const nav = useNav();
  const text = useText();
  const Button = useShellComponent("Button");
  const titleId = useId();
  const showHeader = active === null || active.chrome.header;
  if (!showHeader) return null;
  const backTarget =
    active === null || active.chrome.back === null
      ? undefined
      : registry.find("page", active.chrome.back);
  const link =
    staticPage && backTarget !== undefined && resolution.kind === "page"
      ? nav.href(backTarget, backParams(manifest, backTarget, resolution.params))
      : null;
  return (
    <section className="rex-page-header" aria-labelledby={titleId}>
      <h1 id={titleId} className="rex-page-title">
        {active === null ? NOT_FOUND_TITLE : text(active.chrome.title)}
      </h1>
      {backTarget === undefined ? null : (
        <Button
          data-rex-nav={backTarget.id}
          {...(link?.ok
            ? { href: link.href }
            : { type: "button" as const, onClick: () => nav.back() })}
        >
          Back to {text(backTarget.chrome.title)}
        </Button>
      )}
    </section>
  );
}
