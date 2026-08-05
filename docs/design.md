# Design

Vectoriser keeps one conversion implementation in `src/`. The Bun CLI and browser app only decode PNG input and pass RGBA bytes to that core.

The conversion has four stages:

1. Ignore pixels below the alpha threshold.
2. Build a deterministic adaptive RGB palette with K-means.
3. Quantise opacity independently.
4. Merge equal horizontal runs vertically and emit them as SVG paths.

Every visible source pixel belongs to exactly one generated rectangle. The SVG contains no `<image>` element and no raster data URI.

Batch downloads use ZIP store mode. Files are packaged without compression to avoid wasting time compressing SVG text in the browser.
