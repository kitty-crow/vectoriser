# API

```ts
vectorise(pixels, options?)
```

`pixels` contains `width`, `height` and 8-bit RGBA `data`.

Options:

- `colours`: requested RGB palette size, 2-512
- `alphaLevels`: opacity levels, 1-256
- `alphaThreshold`: alpha values at or below this value are transparent
- `crop`: crop transparent margins before vectorisation; defaults to `true`
- `sampleLimit`: maximum pixels used to train the palette
- `iterations`: palette refinement passes
- `seed`: deterministic sampling seed
- `title`: SVG title
- `precision`: opacity decimal places

The result contains the SVG string and output metrics. `width` and `height` report the final SVG viewport after optional cropping.
