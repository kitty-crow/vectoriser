import { expect, test } from "bun:test";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const index = join(root, "web", "styles.css");
const styles = [
  "tokens.css",
  "base.css",
  "typography.css",
  "header.css",
  "navigation.css",
  "theme-toggle.css",
  "layout.css",
  "panels.css",
  "uploader.css",
  "fields.css",
  "actions.css",
  "files.css",
  "footer.css",
  "pages.css",
  "responsive.css"
] as const;

test("keeps project CSS split by concern", async () => {
  const source = await Bun.file(index).text();
  expect(source.split("\n").filter(Boolean)).toHaveLength(styles.length);

  for (const name of styles) {
    expect(source).toContain(`@import url("./styles/${name}");`);
    expect(await Bun.file(join(root, "web", "styles", name)).exists()).toBe(true);
  }

  expect(await Bun.file(join(root, "web", "style.css")).exists()).toBe(false);
  expect(await Bun.file(join(root, "web", "styles", "kofi.css")).exists()).toBe(false);
  expect(await Bun.file(join(root, "vendor", "pages", "web", "styles", "kofi.css")).exists()).toBe(true);
});

test("uses the shared runtime instead of local duplicates", async () => {
  for (const name of ["boot.ts", "theme.ts", "ver.ts", "readme.ts"]) {
    expect(await Bun.file(join(root, "src", name)).exists()).toBe(false);
  }
});

test("uses template injection markers on every page", async () => {
  const pages = [
    join(root, "web", "index.html"),
    join(root, "web", "about", "index.html"),
    join(root, "web", "readme", "index.html"),
    join(root, "web", "404.html")
  ];

  for (const page of pages) {
    const html = await Bun.file(page).text();
    expect(html).toContain("styles.css");
    expect(html).toContain("<!-- pages:head -->");
    expect(html).toContain("<!-- pages:body -->");
    expect(html).not.toContain("assets/theme.js");
    expect(html).not.toContain("assets/ver.js");
    expect(html).not.toContain("assets/readme.js");
    expect(html).not.toContain("assets/boot.js");
  }
});
