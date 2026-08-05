# Vectoriser

Gapless PNG to SVG vectorisation for Bun and the browser.

Vectoriser preserves transparency, covers every visible source pixel and never embeds the PNG inside the SVG. The same strict TypeScript core powers the package, CLI and GitHub Pages app.

## Browser

Open the [Vectoriser app](https://kitty-crow.github.io/vectoriser/).

The app accepts one or many PNG files by picker or drag and drop. A direct PNG URL can also be processed. Every image is vectorised locally in the browser and can be downloaded separately or packaged in an uncompressed ZIP.

## CLI

```sh
bunx @kitty-crow/vectoriser input.png output.svg
```

```sh
vectoriser input.png output.svg --colours 192 --alpha-levels 32
```

See [CLI options](docs/cli.md).

## Library

```ts
import { vectorise } from "@kitty-crow/vectoriser";

const result = vectorise({ width, height, data }, {
  colours: 128,
  alphaLevels: 16
});

await Bun.write("output.svg", result.svg);
```

`data` is an RGBA byte array. See the [API reference](docs/api.md).

## Output

- Real SVG paths
- Transparent output
- Deterministic results
- No `<image>` element
- No base64 or raster data URI
- One shared implementation for Bun and the browser

The result is a pixel-derived vector reconstruction, not a semantic Bézier redraw. Complex photographs and very large images can create large SVG files. See [Design](docs/design.md).

## Development

Requires Bun 1.2 or newer.

```sh
bun install
bun run check
bun run build
```

`bun run build:web` creates `site/`, the exact static build deployed to GitHub Pages.

## Attribution

Kitty Crow, https://kittycrow.dev

## Licence

MIT © Kitty Crow
