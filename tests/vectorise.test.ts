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

test("creates an uncompressed ZIP", () => {
  const zip = storeZip([{ name: "one.svg", data: new TextEncoder().encode("<svg/>") }]);
  expect(zip[0]).toBe(0x50);
  expect(zip[1]).toBe(0x4b);
  expect(zip[8]).toBe(0);
  expect(zip[9]).toBe(0);
});
