import { join, normalize } from "node:path";

const root = join(import.meta.dir, "..", "site");
const port = Number(Bun.env["PORT"] ?? 4173);
const base = "/vectoriser";

Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path === base) return Response.redirect(`${url.origin}${base}/`, 308);
    if (path.startsWith(`${base}/`)) path = path.slice(base.length);
    if (path.endsWith("/")) path += "index.html";

    const target = normalize(join(root, path));
    if (!target.startsWith(root)) return new Response("Not found", { status: 404 });

    const file = Bun.file(target);
    if (await file.exists()) return new Response(file);

    const nested = Bun.file(join(root, path, "index.html"));
    if (await nested.exists()) return new Response(nested);
    return new Response(Bun.file(join(root, "404.html")), { status: 404 });
  }
});

console.log(`Vectoriser: http://localhost:${port}`);
