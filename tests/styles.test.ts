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
  "kofi.css",
  "pages.css",
  "responsive.css"
] as const;

test("keeps CSS split by concern", async () => {
  const source = await Bun.file(index).text();
  expect(source.split("\n").filter(Boolean)).toHaveLength(styles.length);

  for (const name of styles) {
    expect(source).toContain(`@import url("./styles/${name}");`);
    expect(await Bun.file(join(root, "web", "styles", name)).exists()).toBe(true);
  }

  expect(await Bun.file(join(root, "web", "style.css")).exists()).toBe(false);
});

test("keeps authored CSS out of TypeScript", async () => {
  const theme = await Bun.file(join(root, "src", "theme.ts")).text();
  expect(theme).not.toContain("kofiCss");
  expect(theme).not.toContain("createElement(\"style\")");
});

test("uses the stylesheet index on every page", async () => {
  const pages = [
    join(root, "web", "index.html"),
    join(root, "web", "about", "index.html"),
    join(root, "web", "readme", "index.html")
  ];

  for (const page of pages) {
    const html = await Bun.file(page).text();
    expect(html).toContain("styles.css");
    expect(html).not.toContain("style.css");
  }
});
