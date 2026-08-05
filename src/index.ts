import { crop } from "./crop.ts";
import { normalise } from "./options.ts";
import { makeSvg } from "./svg.ts";
import type { Options, Pixels, Result } from "./types.ts";

export type { Options, Pixels, Result } from "./types.ts";
export const vectorise = (pixels: Pixels, options: Options = {}): Result => {
  const cfg = normalise(options);
  const source = cfg.crop ? crop(pixels, cfg.alphaThreshold) : pixels;
  return makeSvg(source, cfg);
};
