import type { Pixels } from "./types.ts";

export const crop = (pixels: Pixels, threshold: number): Pixels => {
  const { width, height, data } = pixels;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) throw new Error("Image dimensions must be positive integers.");
  if (data.length !== width * height * 4) throw new Error("RGBA data length does not match the image dimensions.");

  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3] ?? 0;
      if (alpha <= threshold) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }

  if (right < 0 || bottom < 0) return pixels;
  if (left === 0 && top === 0 && right === width - 1 && bottom === height - 1) return pixels;

  const croppedWidth = right - left + 1;
  const croppedHeight = bottom - top + 1;
  const cropped = new Uint8Array(croppedWidth * croppedHeight * 4);

  for (let y = 0; y < croppedHeight; y += 1) {
    const from = ((top + y) * width + left) * 4;
    const to = from + croppedWidth * 4;
    cropped.set(data.subarray(from, to), y * croppedWidth * 4);
  }

  return { width: croppedWidth, height: croppedHeight, data: cropped };
};
