# Web app

The browser app decodes PNG files with browser image APIs and sends RGBA data to a module worker. The worker imports the shared vectoriser core.

`src/build.ts` compiles the Vectoriser application assets and delegates GitHub Pages routing, shared runtime generation, `version.json` copying and `.nojekyll` output to the pinned `vendor/pages` submodule. GitHub Pages deploys `site/` from the `main` workflow.

The template provides theme state, Ko-fi behaviour, README rendering and version loading. The consuming repository keeps its existing HTML, logo, favicon, content and application styling.

CSS is organised under `web/styles/` by concern. `web/styles.css` imports project files in dependency order. Shared Ko-fi positioning is selected from the template and generated under `site/assets/pages/`; project CSS remains local and loads afterwards.

The About page is client-facing. The README page renders the repository README for developers.
