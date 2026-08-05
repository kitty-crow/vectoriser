#!/usr/bin/env bun
import { PNG } from "pngjs";
import { vectorise, type Options } from "./index.ts";

const help = `Vectoriser\n\nUsage: vectoriser <input.png> [output.svg] [options]\n\nOptions:\n  --colours <n>       Palette size, 2-512\n  --alpha-levels <n>  Opacity levels, 1-256\n  --threshold <n>     Transparent alpha threshold, 0-254\n  --iterations <n>    Palette refinement passes, 1-100\n  --seed <n>          Deterministic seed\n  --help              Show this help\n\nKitty Crow, https://kittycrow.dev`;

const args = Bun.argv.slice(2);
if (args.length === 0 || args.includes("--help")) { console.log(help); process.exit(0); }
const input = args[0];
if (!input) throw new Error("Missing input PNG.");
const output = args[1]?.startsWith("--") || !args[1] ? input.replace(/\.png$/i, "") + ".svg" : args[1];
const value = (name: string): number | undefined => {
  const at = args.indexOf(name);
  if (at < 0) return undefined;
  const raw = args[at + 1];
  if (!raw) throw new Error(`${name} requires a value.`);
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) throw new Error(`${name} must be numeric.`);
  return parsed;
};
const png = PNG.sync.read(Buffer.from(await Bun.file(input).arrayBuffer()));
const cliOptions: { -readonly [K in keyof Options]: Options[K] } = { title: input.split(/[\\/]/).pop() ?? "Vectorised image" };
for (const [flag, key] of [["--colours", "colours"], ["--alpha-levels", "alphaLevels"], ["--threshold", "alphaThreshold"], ["--iterations", "iterations"], ["--seed", "seed"]] as const) {
  const parsed = value(flag);
  if (parsed !== undefined) cliOptions[key] = parsed;
}
const result = vectorise({ width: png.width, height: png.height, data: png.data }, cliOptions);
await Bun.write(output, result.svg);
console.log(`${output}: ${result.colours} colours, ${result.paths} paths, ${result.rectangles} rectangles`);
