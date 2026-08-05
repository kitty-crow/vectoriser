import { chmod, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { build as buildPages, load as loadPages } from "../vendor/pages/src/index.ts";

const root = join(import.meta.dir, "..");
const src = join(root, "src");
const dist = join(root, "dist");
const site = join(root, "site");
const assets = join(site, "assets");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const pages = await loadPages(join(root, "pages.config.ts"));
await buildPages(pages);
await mkdir(assets, { recursive: true });

const lib = await Bun.build({
  entrypoints: [join(src, "index.ts")],
  outdir: dist,
  target: "bun",
  format: "esm",
  sourcemap: "external"
});
const cli = await Bun.build({
  entrypoints: [join(src, "cli.ts")],
  outdir: dist,
  target: "bun",
  format: "esm",
  sourcemap: "external"
});
const app = await Bun.build({
  entrypoints: [
    join(src, "web.ts"),
    join(src, "worker.ts")
  ],
  outdir: assets,
  target: "browser",
  format: "esm",
  minify: true,
  sourcemap: "none"
});

for (const result of [lib, cli, app]) {
  if (result.success) continue;
  for (const log of result.logs) console.error(log);
  throw new Error("Build failed.");
}

await chmod(join(dist, "cli.js"), 0o755);
