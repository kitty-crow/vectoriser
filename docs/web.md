# Web app

The browser app decodes PNG files with browser image APIs and sends RGBA data to a module worker. The worker imports the shared vectoriser core.

`src/build.ts` bundles browser TypeScript and copies `web/` into `site/`. GitHub Pages deploys `site/` from the `main` workflow.

The About page is client-facing. The README page renders the repository README for developers.
