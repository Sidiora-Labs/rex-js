# Developing Rex

Use this guide to build and test Rex. To build an app with Rex, start with the [README](../README.md).

## Workspace layout

The repository is a pnpm workspace (`pnpm-workspace.yaml`: `packages/*` and `examples/*`). Node 22.19+, 24.11+ or 26+ is required (`^22.19.0 || ^24.11.0 || >=26.0.0`, the `engines` range in `package.json` and `packages/rex/package.json`); pnpm is pinned to `10.27.0`.

```
packages/rex/            the @sidioralabs/rex package
  src/core/              primitives, protocol constants, stores, journal, flow
  src/schema/            field helpers on zod/mini (rex/schema)
  src/config.ts          rex/config
  src/manifest/          manifest types, builder, scanner, AGENTS.md renderer, sidecar schema (rex/manifest)
  src/server/            Hono server, oRPC action router, audit ledger, flow procedures, Node server
  src/server/routes/, middleware/, adapters/
                         the /rex routes, the CORS, security and telemetry middleware, the Node, Bun, Deno and edge adapters
  src/server-only.ts     rex/server-only
  src/client/            React runtime: app, router, nav, act, page host, shell, overlays
  src/client/agent/      addressing, sidecar, outcome region, palette, shortcuts, URL invocation, confirmation, density, flow gates
  src/client/interop/, media/, i18n/, devtools/, shell/
                         rex/client/interop, rex/client/media, rex/client/i18n, rex/devtools and the shell slots
  src/check/             checker engine, source loader, formatters, rules/
  src/vite/              Vite plugin and virtual module generators
  src/cli/               CLI entry, templates, commands/
  src/cli/codemods/      rex migrate codemods
  src/cli/gen/           rex new generators
  src/designx/           the DesignX map and standard set (rex/designx)
  src/eslint/, src/prettier.ts
                         lint and format presets (rex/eslint, rex/prettier)
  src/testing/           rex/testing
  src/store/             Drizzle store adapter
examples/demo/           the wallet demo app and its Playwright walk
tools/                   release gates, the docs link and API checks, the error catalog generator and the license review
```

Run `rex manifest` in `examples/demo` to generate its `AGENTS.md`.

## Scripts

| Where           | Script                                                 | Runs                                                                                                                     |
| --------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| root            | `pnpm build`                                           | `pnpm -r --filter @sidioralabs/rex build`                                                                                |
| root            | `pnpm typecheck`                                       | `pnpm -r typecheck`                                                                                                      |
| root            | `pnpm test`                                            | `pnpm -r test`                                                                                                           |
| root            | `pnpm check`                                           | the demo's `check` script                                                                                                |
| root            | `pnpm dev`                                             | the demo's `dev` script                                                                                                  |
| `packages/rex`  | `typecheck`                                            | `tsc -p tsconfig.json --noEmit`                                                                                          |
| `packages/rex`  | `test`                                                 | `vitest run`                                                                                                             |
| `packages/rex`  | `build`                                                | clean `dist/`, `tsc -p tsconfig.build.json` with source maps and declaration maps, copy the CSS files and `rex-app.d.ts` |
| `examples/demo` | `dev`, `build`, `check`, `manifest`                    | `rex dev`, `rex build`, `rex check`, `rex manifest`                                                                      |
| `examples/demo` | `start`                                                | `node dist/server.js`                                                                                                    |
| `examples/demo` | `test`                                                 | `rex check && playwright test` over operability, nojs, axe, vitals, lighthouse and screenshots                           |
| `examples/demo` | `test:unit`                                            | `vitest run` (the page tests on rex/testing)                                                                             |
| `examples/demo` | `test:vitals`                                          | `playwright test e2e/vitals.spec.ts e2e/lighthouse.ts`                                                                   |
| `examples/demo` | `lint`, `format`                                       | `eslint .`, `prettier --write .`                                                                                         |
| root            | `pnpm docs:errors`, `pnpm docs:api`, `pnpm docs:check` | regenerate docs/errors.md and docs/api, check links and API freshness                                                    |

The demo calls the built bin (`packages/rex/dist/cli/index.js`), so run `pnpm -C packages/rex build` and then `pnpm install --offline` (which links the bin) before any demo script. The `exports` map of `packages/rex/package.json` resolves every entry to `dist`; workspace packages reach `src` only through the `rex-source` export condition, which `tsconfig.base.json` and `site/tsconfig.json` (`customConditions`), the Vitest configs (`resolve.conditions`) and `rex dev` inside this repository select.

## Tests

### Unit and integration tests

`packages/rex/vitest.config.ts` defines two Vitest projects:

| Project | Environment | Files               |
| ------- | ----------- | ------------------- |
| `node`  | Node        | `src/**/*.test.ts`  |
| `dom`   | happy-dom   | `src/**/*.test.tsx` |

There are 98 test files next to the code they test (two more inside checker fixtures are excluded by vitest). React tests use `@testing-library/react` and wouter's `memoryLocation`; server tests call real `createRexServer` apps; CLI tests run the CLI and generated apps for real. Shared test inputs:

- `src/check/fixtures/<rule>/{pass,fail}/` hold small apps that each rule must accept or reject; `src/check/fixtures/all` and `engine` serve the engine and `runCheck` tests.
- `src/client/fixtures/page-basic` and `page-second` are page folders used by the client tests; `src/client/fixtures/compiler/board.tsx` is the component `compiler.test.tsx` builds with the Vite plugin, compiler on and off.
- `src/manifest/fixtures` is the app used by the scanner tests.
- `src/core/store.conformance.ts` exports `runStoreConformance(name, makeStore)`, which the memory store and the Drizzle store tests both run.

Run one file with `pnpm -C packages/rex exec vitest run <path>`, the whole package with `pnpm -C packages/rex test`.

The code graph indexes these wouter locations from the tests as routes. They are test-only paths, not routes of any app:

| Route         | Test                                                                                                                   |
| ------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `* /`         | `src/client/act.test.tsx`, `src/client/agent/flow.test.tsx`, `src/core/protocol.test.ts` (the initial memory location) |
| `* /nowhere`  | `src/client/agent/address.test.tsx` (an unknown route renders not-found)                                               |
| `* /board`    | `src/client/agent/address.test.tsx`                                                                                    |
| `* /send`     | `src/client/overlay.test.tsx` (overlay declaration drift)                                                              |
| `* /rex/echo` | `src/vite/vite.test.ts` (the dev server forwards `/rex` requests and the density header to the app server)             |

Test helper functions and fixture types are indexed in [reference.md](reference.md).

### The operability walk

`examples/demo/e2e/operability.spec.ts` with the helpers in `examples/demo/e2e/walk.ts` and `examples/demo/playwright.config.ts` (Chromium, one worker, no retries, 240 second test timeout). The walk builds the demo, starts `dist/server.js` on a free port, and checks every page in `default` and `agent` density: one ready sidecar matching the manifest, the root density attribute, the addressed landmarks, sidecar parity with the visible controls, 44px hit targets in agent density, every action by click, key, URL and palette, and every overlay by Escape, by its close control and by typed input. A separate test runs as the `guest` actor and checks that disallowed actions are listed with a reason, disabled, and not executed. Reports are written to `examples/demo/e2e/report/<page>.json` (`PageReport`: page, actor, the checks per density, failures). The release checks include this walk.

The demo also carries the no-JS walk (`e2e/nojs.spec.ts`, a context with `javaScriptEnabled: false` that posts the send form and the about page's feedback form), the axe pass (`e2e/axe.spec.ts`), the vitals gate (`e2e/vitals.spec.ts`, LCP, CLS and INP thresholds of 2500 ms, 0.1 and 200 ms, written to `e2e/report/vitals.json`), the Lighthouse run (`e2e/lighthouse.ts`, performance 90 and accessibility 95, written to `e2e/report/lighthouse.json`) and the screenshots (`e2e/screenshots.spec.ts`, PNGs under `e2e/report/screenshots`); the demo `test` script runs all of them after `rex check`.

## Before opening a pull request

Run `pnpm install --frozen-lockfile` at the workspace root. Use `pnpm build`, `pnpm typecheck`, `pnpm lint` and `pnpm format:check` to check your changes. Run the relevant tests and include the results in your pull request.

For documentation changes, run `pnpm docs:check` and check the affected pages. See [CONTRIBUTING.md](../CONTRIBUTING.md) for conventions and [GOVERNANCE.md](../GOVERNANCE.md) for review and release roles.

## Release gates

`tools/gate-test.sh` runs the workspace tests, checks the test ratio and exercises navigation and the packaged CLI. `tools/gate-lint.sh` checks types, lint, formatting, the demo and site at runtime, dependencies, licenses and generated files. See [release authority](../GOVERNANCE.md#release-authority) for the required checks.

## Releasing

The release path (version bump, changelog entry, tag, the `release.yml` workflow with provenance and the npm trusted-publisher settings) is documented in [releasing.md](releasing.md). `pnpm smoke` runs the package smoke test the release workflow runs.
