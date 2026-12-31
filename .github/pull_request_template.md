## Scope

<!-- Link the relevant issue or requirement. -->

## What changed

<!-- The real change, in the words of the commit title. -->

## Verify evidence

<!-- List the checks and results. -->

## Gates

- [ ] Typecheck: `pnpm -r typecheck` passes.
- [ ] Tests with coverage: `pnpm -C packages/rex exec vitest run --coverage` passes with the
      thresholds intact.
- [ ] `rex check` on the demo: `pnpm -C packages/rex build && pnpm -C examples/demo exec rex check`
      reports no errors.
- [ ] The walks: `pnpm -C examples/demo test` passes (operability, no-JS, axe, vitals, Lighthouse
      and screenshots), or the change touches nothing the demo renders and the description says so.
- [ ] Docs updated: `docs/`, `README.md`, `CHANGELOG.md` and the generated `examples/demo/AGENTS.md`
      (`rex manifest`) reflect the change, and `pnpm docs:check` passes.
- [ ] The relevant requirements and acceptance criteria are current. The standards table matches
      the catalog and `node tools/freshness.mjs --check` passes.
- [ ] Each commit has a short, descriptive title.

## Checks

- [ ] No assertion relaxed, bound loosened, type widened, silent fallback added, test skipped or
      deleted, or check disabled to make anything pass.
- [ ] No stubs, mocks or fake test doubles; the tests run real code paths with real types.
- [ ] Every control added or changed has its `data-rex` address, its sidecar entry and a visible
      counterpart, with no hover-only or drag-only interaction.
- [ ] No second pattern for anything Rex already has one pattern for.
- [ ] A breaking change carries a `deprecated()` warning with a REX code, a `rex migrate` codemod
      where code can be rewritten mechanically, and a CHANGELOG entry with its migration.
- [ ] Outstanding checks are identified for review.
