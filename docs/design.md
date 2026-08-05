# Design

The browser and CLI use the same `vectorise` function.

1. Read PNG pixels as 8-bit RGBA.
2. Ignore alpha values at or below the threshold.
3. Train a deterministic RGB palette on an adaptive sample.
4. Assign every visible pixel to one RGB and alpha label.
5. Merge equal horizontal runs through consecutive rows.
6. Write one SVG path per used label.

No `<image>` element or raster data URI is emitted.
