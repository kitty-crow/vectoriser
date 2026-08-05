# Web app

The browser app decodes PNG files with browser image APIs and sends RGBA data to a module worker. The worker imports the shared vectoriser core.

`src/build.ts` bundles browser TypeScript, copies `web/` into `site/`, and copies `version.json` for the footer. GitHub Pages deploys `site/` from the `main` workflow.

CSS is organised under `web/styles/` by concern. `web/styles.css` imports those files in dependency order. The files use native CSS nesting and remain readable in the deployed site. Runtime TypeScript handles behaviour only and does not inject stylesheet rules.

The About page is client-facing. The README page renders the repository README for developers.
