# Vectoriser

Strict TypeScript PNG-to-SVG vectorisation for Bun and the browser. Output is made from SVG paths and never embeds the source raster.

## Install

```bash
git submodule update --init --recursive
bun install
bun run check
bun run build
```

## Browser

```bash
bun run site:build
bun run site:dev
```

Open `http://localhost:4173`.

The Pages app supports:

- single and batch PNG input
- file selection, drag and drop, clipboard images and direct URLs
- immediate thumbnails, names, dimensions and sizes
- transparent-margin cropping
- per-file SVG downloads
- uncompressed ZIP batch export
- local browser processing
- operating-system theme detection with a saved override

Authored browser logic lives in `src/`. `src/build.ts` generates the application JavaScript in `site/assets`; generated files are not committed.

GitHub Pages structure, route compilation, theme state, Ko-fi behaviour, README rendering and version loading come from the pinned `vendor/pages` submodule. Project markup, branding and application CSS remain local.

CSS is authored under `web/styles/`, split by concern and written with native nesting. `web/styles.css` is the project index. Shared Ko-fi layout is selected from the Pages dependency during the site build.

## CLI

One file:

```bash
bun run cli -- image.png -o image.svg
```

Batch output:

```bash
bun run cli -- one.png two.png --out-dir output
```

Batch output and an uncompressed ZIP:

```bash
bun run cli -- one.png two.png --out-dir output --zip output/vectorised.zip
```

Options:

```text
-o, --output <path>   Output path for one input
--out-dir <dir>       Output directory for one or more inputs
--zip <path>          Store SVG files in an uncompressed ZIP
--colours <n>         Palette size, 2-512
--alpha-levels <n>    Opacity levels, 1-256
--threshold <n>       Transparent alpha threshold, 0-254
--crop                Crop transparent margins (default)
--no-crop             Retain the source viewport
--sample-limit <n>    Maximum palette training pixels
--iterations <n>      Palette refinement passes, 1-100
--seed <n>            Deterministic seed
```

## API

```ts
import { vectorise } from "@kitty-crow/vectoriser";

const result = vectorise(
  { width, height, data: rgba },
  { colours: 128, alphaLevels: 16, crop: true }
);

console.log(result.svg);
```

`data` must contain one 8-bit RGBA value per pixel. See [API](docs/api.md).

## Output

Vectoriser crops transparent margins by default, quantises colour and alpha, labels every visible pixel, merges matching horizontal runs vertically, and writes each label as an SVG path. It does not discard small visible regions, so the path field remains gapless at source-pixel resolution.

The result is a pixel-derived vector reconstruction. It is not a semantic redraw into a small number of Bézier shapes. Photographs and large images can produce large SVG files.

## Versioning

`package.json` and `version.json` must contain the same semantic version. The shared Pages runtime reads `version.json` for the site footer.

Run the **Chore version** workflow to increment patch, minor or major. The workflow checks, builds, commits, tags and deploys the selected version.

```bash
bun src/version.ts check
```

## Project layout

```text
src/           vectoriser core, CLI, browser app, worker and build entry
web/           authored project HTML, stylesheet index, logo and favicon
web/styles/    project-specific concern-separated native CSS
vendor/pages/  pinned shared GitHub Pages dependency
tests/         Bun tests
docs/          implementation documentation
site/          generated GitHub Pages output
dist/          generated package and CLI output
```

## Documentation

- [API](docs/api.md)
- [CLI](docs/cli.md)
- [Design](docs/design.md)
- [Web app](docs/web.md)

## Author

Kitty Crow  
https://kittycrow.dev

## Licence

[MIT](LICENSE)
