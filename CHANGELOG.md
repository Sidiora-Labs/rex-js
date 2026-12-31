# Changelog

Rex features by version.

## [0.3.0] - 2026-10-05

### Highlights

- Build for Node, Bun, Deno, edge runtimes or static hosting. The release workflow supports npm provenance and GitHub Pages deployment.
- `rex build --target static` produces prerendered pages, route shells, `rex/manifest` and `404.html`.
- Streaming server rendering inlines completed Suspense boundaries on GET requests and supports nonce-based content security policies and the `rex-outcome` cookie.
- `rex new --ui designx` generates a `Shell.tsx` that connects Button, Sheet, PaletteItem, Outcome and Nav to DesignX components. The demo includes a wallet interface.
- Define messages for each locale and look up error codes and hints in the error catalog.
- Test pages with `rex/testing`. Run `rex check --runtime` to mount each page in happy-dom for each actor and see runtime and parity results alongside static checks.
- The CI workflow checks accessibility, builds the package and tests the tarball before publication.
- Search the documentation and browse the generated API reference at `/api`.
