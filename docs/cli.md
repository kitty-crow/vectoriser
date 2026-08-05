# CLI

```bash
vectoriser image.png -o image.svg
vectoriser one.png two.png --out-dir output
vectoriser one.png two.png --zip vectorised.zip
```

Transparent margins are cropped by default. Use `--no-crop` to retain the source viewport, or `--crop` to state the default explicitly.

Batch ZIP files use the ZIP store method. SVG data is not compressed.
