import { chmod, cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const src = join(root, "src");
const web = join(root, "web");
const dist = join(root, "dist");
const site = join(root, "site");
const assets = join(site, "assets");

await rm(dist, { recursive: true, force: true });
await rm(site, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await mkdir(assets, { recursive: true });
await cp(web, site, { recursive: true });
await cp(join(root, "version.json"), join(site, "version.json"));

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
const boot = await Bun.build({
  entrypoints: [join(src, "boot.ts")],
  outdir: assets,
  target: "browser",
  format: "iife",
  minify: true,
  naming: "boot.js"
});
const app = await Bun.build({
  entrypoints: [
    join(src, "web.ts"),
    join(src, "worker.ts"),
    join(src, "theme.ts"),
    join(src, "readme.ts"),
    join(src, "ver.ts")
  ],
  outdir: assets,
  target: "browser",
  format: "esm",
  minify: true,
  sourcemap: "none"
});

for (const result of [lib, cli, boot, app]) {
  if (result.success) continue;
  for (const log of result.logs) console.error(log);
  throw new Error("Build failed.");
}

await chmod(join(dist, "cli.js"), 0o755);
await writeFile(join(site, ".nojekyll"), "", "utf8");
await writeFile(
  join(site, "404.html"),
  '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f5f6fb"><title>Not found · Vectoriser</title><script src="./assets/boot.js"></script><link rel="icon" href="./favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="./styles.css"></head><body><main class="main"><section class="panel empty"><h1>Page not found</h1><a class="button button--primary" href="./">Open Vectoriser</a></section></main></body></html>',
  "utf8"
);
