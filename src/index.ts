import { normalise } from "./options.ts";
import { makeSvg } from "./svg.ts";
import type { Options, Pixels, Result } from "./types.ts";

export type { Options, Pixels, Result } from "./types.ts";
export const vectorise = (pixels: Pixels, options: Options = {}): Result => makeSvg(pixels, normalise(options));
