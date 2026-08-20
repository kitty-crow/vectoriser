import { expect, test } from "bun:test";
import { join } from "node:path";
import { check, load } from "../vendor/pages/src/index.ts";

const root = join(import.meta.dir, "..");
const pin = "b0e7a32e71d2fe1092bb78773f816139f4f10cbb";

test("pins the shared Pages template as a submodule", async () => {
  const modules = await Bun.file(join(root, ".gitmodules")).text();
  expect(modules).toContain("vendor/pages");
  expect(modules).toContain("kitty-crow/github-pages-template.git");

  const result = Bun.spawnSync(["git", "-C", join(root, "vendor", "pages"), "rev-parse", "HEAD"]);
  expect(result.exitCode).toBe(0);
  expect(result.stdout.toString().trim()).toBe(pin);
});

test("accepts the Vectoriser Pages configuration", async () => {
  const loaded = await load(join(root, "pages.config.ts"));
  await check(loaded);

  expect(loaded.cfg.source).toBe("web");
  expect(loaded.cfg.out).toBe("site");
  expect(loaded.cfg.pages.map(page => page.route)).toEqual(["/", "/about/", "/readme/", "/404.html"]);
  expect(loaded.cfg.css?.files).toEqual(["kofi.css"]);
});
