import { expect, test } from "bun:test";
import { vectorise } from "../src/index.ts";
import { storeZip } from "../src/zip.ts";

test("creates a path-only SVG", () => {
  const result = vectorise(
    { width: 2, height: 1, data: new Uint8Array([255, 0, 0, 255, 0, 0, 0, 0]) },
    { colours: 2, alphaLevels: 4 }
  );
  expect(result.svg).toContain("<path");
  expect(result.svg).not.toContain("<image");
  expect(result.svg).not.toContain("data:image");
  expect(result.visiblePixels).toBe(1);
});

test("adapts the palette to the source", () => {
  const result = vectorise(
    { width: 2, height: 1, data: new Uint8Array([1, 2, 3, 255, 1, 2, 3, 255]) },
    { colours: 512 }
  );
  expect(result.colours).toBe(1);
});

test("crops transparent margins by default", () => {
  const data = new Uint8Array(4 * 3 * 4);
  data.set([255, 0, 128, 255], (1 * 4 + 2) * 4);
  const result = vectorise({ width: 4, height: 3, data }, { colours: 2 });
  expect(result.width).toBe(1);
  expect(result.height).toBe(1);
  expect(result.svg).toContain('viewBox="0 0 1 1"');
  expect(result.svg).toContain("M0 0h1v1h-1Z");
});

test("can retain the source viewport", () => {
  const data = new Uint8Array(4 * 3 * 4);
  data.set([255, 0, 128, 255], (1 * 4 + 2) * 4);
  const result = vectorise({ width: 4, height: 3, data }, { colours: 2, crop: false });
  expect(result.width).toBe(4);
  expect(result.height).toBe(3);
  expect(result.svg).toContain('viewBox="0 0 4 3"');
  expect(result.svg).toContain("M2 1h1v1h-1Z");
});

test("creates an uncompressed ZIP", () => {
  const zip = storeZip([{ name: "one.svg", data: new TextEncoder().encode("<svg/>") }]);
  expect(zip[0]).toBe(0x50);
  expect(zip[1]).toBe(0x4b);
  expect(zip[8]).toBe(0);
  expect(zip[9]).toBe(0);
});
