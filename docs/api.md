# API

```ts
import { vectorise } from "@kitty-crow/vectoriser";
const result = vectorise({ width, height, data }, { colours: 128, alphaLevels: 16 });
```

`data` must contain exactly `width × height × 4` RGBA bytes.

| Option | Default | Range | Purpose |
| --- | ---: | ---: | --- |
| `colours` | 128 | 2–512 | Maximum RGB palette size |
| `alphaLevels` | 16 | 1–256 | Quantised opacity levels |
| `alphaThreshold` | 1 | 0–254 | Pixels at or below this alpha are transparent |
| `sampleLimit` | 100000 | 1000–1000000 | Pixels used to train the palette |
| `iterations` | 18 | 1–100 | K-means refinement passes |
| `seed` | 42 | 0–2147483647 | Deterministic palette seed |
| `title` | Vectorised image | text | SVG title |
| `precision` | 4 | 0–6 | Opacity decimal places |
