import type { Config, Options } from "./types.ts";

const integer = (value: number | undefined, fallback: number, min: number, max: number): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
};

export const normalise = (options: Options = {}): Config => ({
  colours: integer(options.colours, 128, 2, 512),
  alphaLevels: integer(options.alphaLevels, 16, 1, 256),
  alphaThreshold: integer(options.alphaThreshold, 1, 0, 254),
  sampleLimit: integer(options.sampleLimit, 100_000, 1_000, 1_000_000),
  iterations: integer(options.iterations, 18, 1, 100),
  seed: integer(options.seed, 42, 0, 0x7fffffff),
  title: options.title?.trim() || "Vectorised image",
  precision: integer(options.precision, 4, 0, 6),
  crop: options.crop ?? true
});
