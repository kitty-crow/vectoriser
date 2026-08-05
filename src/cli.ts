#!/usr/bin/env bun
import { basename, extname, join } from "node:path";
import { mkdir } from "node:fs/promises";
import { PNG } from "pngjs";
import { vectorise, type Options } from "./index.ts";
import { storeZip, type ZipFile } from "./zip.ts";

const help = `Vectoriser

Usage:
  vectoriser <input.png> [-o output.svg] [options]
  vectoriser <input.png> <input.png> --out-dir <dir> [--zip batch.zip] [options]

Options:
  -o, --output <path>   Output path for one input
  --out-dir <dir>       Output directory for one or more inputs
  --zip <path>          Store generated SVG files in an uncompressed ZIP
  --colours <n>         Palette size, 2-512
  --alpha-levels <n>    Opacity levels, 1-256
  --threshold <n>       Transparent alpha threshold, 0-254
  --crop                Crop transparent margins (default)
  --no-crop             Retain the source viewport
  --sample-limit <n>    Maximum palette training pixels
  --iterations <n>      Palette refinement passes, 1-100
  --seed <n>            Deterministic seed
  --help                Show help

Kitty Crow, https://kittycrow.dev`;

interface Args {
  readonly inputs: string[];
  readonly output?: string;
  readonly outDir?: string;
  readonly zip?: string;
  readonly options: Options;
}

const value = (args: string[], at: number, flag: string): string => {
  const next = args[at + 1];
  if (!next || next.startsWith("-")) throw new Error(`${flag} requires a value.`);
  return next;
};

const number = (raw: string, flag: string): number => {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) throw new Error(`${flag} must be numeric.`);
  return parsed;
};

const parse = (argv: string[]): Args => {
  if (argv.length === 0 || argv.includes("--help")) {
    console.log(help);
    process.exit(0);
  }

  const inputs: string[] = [];
  const options: { -readonly [K in keyof Options]: Options[K] } = {};
  let output: string | undefined;
  let outDir: string | undefined;
  let zip: string | undefined;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg) continue;
    if (!arg.startsWith("-")) {
      inputs.push(arg);
      continue;
    }
    if (arg === "--crop") {
      options.crop = true;
      continue;
    }
    if (arg === "--no-crop") {
      options.crop = false;
      continue;
    }

    const raw = value(argv, i, arg);
    i += 1;
    switch (arg) {
      case "-o":
      case "--output": output = raw; break;
      case "--out-dir": outDir = raw; break;
      case "--zip": zip = raw; break;
      case "--colours": options.colours = number(raw, arg); break;
      case "--alpha-levels": options.alphaLevels = number(raw, arg); break;
      case "--threshold": options.alphaThreshold = number(raw, arg); break;
      case "--sample-limit": options.sampleLimit = number(raw, arg); break;
      case "--iterations": options.iterations = number(raw, arg); break;
      case "--seed": options.seed = number(raw, arg); break;
      default: throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (inputs.length === 0) throw new Error("Add at least one PNG input.");
  if (output && inputs.length !== 1) throw new Error("--output accepts one input. Use --out-dir for a batch.");
  if (!output && !outDir && !zip && inputs.length > 1) throw new Error("Batch input requires --out-dir, --zip, or both.");
  return { inputs, options, ...(output ? { output } : {}), ...(outDir ? { outDir } : {}), ...(zip ? { zip } : {}) };
};

const svgName = (path: string): string => `${basename(path, extname(path))}.svg`;
const cfg = parse(Bun.argv.slice(2));
if (cfg.outDir) await mkdir(cfg.outDir, { recursive: true });
const archived: ZipFile[] = [];
const used = new Map<string, number>();

for (const input of cfg.inputs) {
  const bytes = Buffer.from(await Bun.file(input).arrayBuffer());
  const png = PNG.sync.read(bytes);
  const result = vectorise(
    { width: png.width, height: png.height, data: png.data },
    { ...cfg.options, title: basename(input) }
  );
  const base = svgName(input);
  const seen = used.get(base) ?? 0;
  used.set(base, seen + 1);
  const name = seen === 0 ? base : base.replace(/\.svg$/i, `-${seen + 1}.svg`);
  const target = cfg.output ?? (cfg.outDir ? join(cfg.outDir, name) : name);

  if (cfg.output || cfg.outDir || !cfg.zip) {
    await Bun.write(target, result.svg);
    console.log(`${target}: ${result.width} × ${result.height}, ${result.colours} colours, ${result.paths} paths, ${result.rectangles} rectangles`);
  }
  archived.push({ name, data: new TextEncoder().encode(result.svg) });
}

if (cfg.zip) {
  await Bun.write(cfg.zip, storeZip(archived));
  console.log(`${cfg.zip}: ${archived.length} SVG file${archived.length === 1 ? "" : "s"}, stored without compression`);
}
