import type { Config, Pixels, Result } from "./types.ts";
import { quantise } from "./palette.ts";

interface Rect { readonly x: number; readonly y: number; readonly width: number; readonly height: number; }

const escape = (text: string): string => text.replace(/[&<>"']/g, value => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[value] ?? value);

export const makeSvg = (pixels: Pixels, cfg: Config): Result => {
  const { width, height, data } = pixels;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new Error("Image dimensions must be positive integers.");
  if (data.length !== width * height * 4) throw new Error("RGBA data length does not match the image dimensions.");

  const visible: number[] = [];
  let visiblePixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    if ((data[i + 3] ?? 0) <= cfg.alphaThreshold) continue;
    visible.push(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
    visiblePixels += 1;
  }
  const rgb = Uint8Array.from(visible);
  const palette = quantise(rgb, cfg.colours, cfg.sampleLimit, cfg.iterations, cfg.seed);
  const labels = new Int32Array(width * height).fill(-1);
  let cursor = 0;
  for (let i = 0; i < width * height; i += 1) {
    const alpha = data[i * 4 + 3] ?? 0;
    if (alpha <= cfg.alphaThreshold) continue;
    const alphaIndex = cfg.alphaLevels === 1 ? 0 : Math.round((alpha / 255) * (cfg.alphaLevels - 1));
    labels[i] = (palette.labels[cursor] ?? 0) + palette.count * alphaIndex;
    cursor += 1;
  }

  const byLabel = new Map<number, Rect[]>();
  let active = new Map<string, Rect>();
  for (let y = 0; y < height; y += 1) {
    const current = new Map<string, Rect>();
    let x = 0;
    while (x < width) {
      const label = labels[y * width + x] ?? -1;
      let end = x + 1;
      while (end < width && labels[y * width + end] === label) end += 1;
      if (label >= 0) {
        const key = `${label}:${x}:${end}`;
        const previous = active.get(key);
        current.set(key, previous ? { ...previous, height: previous.height + 1 } : { x, y, width: end - x, height: 1 });
      }
      x = end;
    }
    for (const [key, rect] of active) {
      if (current.has(key)) continue;
      const label = Number(key.slice(0, key.indexOf(":")));
      const list = byLabel.get(label) ?? [];
      list.push(rect);
      byLabel.set(label, list);
    }
    active = current;
  }
  for (const [key, rect] of active) {
    const label = Number(key.slice(0, key.indexOf(":")));
    const list = byLabel.get(label) ?? [];
    list.push(rect);
    byLabel.set(label, list);
  }

  const paths: string[] = [];
  let rectangles = 0;
  for (const [label, rects] of [...byLabel.entries()].sort((a, b) => a[0] - b[0])) {
    rectangles += rects.length;
    const alphaIndex = Math.floor(label / palette.count);
    const colourIndex = label % palette.count;
    const red = palette.colours[colourIndex * 3] ?? 0;
    const green = palette.colours[colourIndex * 3 + 1] ?? 0;
    const blue = palette.colours[colourIndex * 3 + 2] ?? 0;
    const opacity = cfg.alphaLevels === 1 ? 1 : alphaIndex / (cfg.alphaLevels - 1);
    const d = rects.map(rect => `M${rect.x} ${rect.y}h${rect.width}v${rect.height}h-${rect.width}Z`).join("");
    paths.push(`  <path fill="#${red.toString(16).padStart(2, "0")}${green.toString(16).padStart(2, "0")}${blue.toString(16).padStart(2, "0")}" fill-opacity="${opacity.toFixed(cfg.precision)}" d="${d}"/>`);
  }

  const svg = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <title>${escape(cfg.title)}</title>`,
    "  <desc>Vectorised by Kitty Crow, https://kittycrow.dev. Path-only SVG with no embedded raster image.</desc>",
    '  <g shape-rendering="crispEdges">',
    ...paths.map(path => `  ${path}`),
    "  </g>",
    "</svg>",
    ""
  ].join("\n");

  return { svg, width, height, colours: palette.count, alphaLevels: cfg.alphaLevels, paths: paths.length, rectangles, visiblePixels };
};
