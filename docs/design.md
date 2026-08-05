# Design

The browser and CLI use the same `vectorise` function.

1. Read PNG pixels as 8-bit RGBA.
2. Find the visible alpha bounds and crop transparent margins when enabled.
3. Ignore alpha values at or below the threshold.
4. Train a deterministic RGB palette on an adaptive sample.
5. Assign every visible pixel to one RGB and alpha label.
6. Merge equal horizontal runs through consecutive rows.
7. Write one SVG path per used label.

No `<image>` element or raster data URI is emitted.
