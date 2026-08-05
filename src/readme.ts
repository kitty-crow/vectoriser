interface MarkedApi { parse(src: string): string | Promise<string>; }
interface PurifyApi { sanitize(src: string): string; }

const page = document.getElementById("readme");
const status = document.getElementById("readme-status");
if (!page || !status) throw new Error("README page is incomplete.");

const libs = window as unknown as { marked?: MarkedApi; DOMPurify?: PurifyApi };
if (!libs.marked || !libs.DOMPurify) throw new Error("README renderer did not load.");

try {
  const response = await fetch("https://raw.githubusercontent.com/kitty-crow/vectoriser/main/README.md", { cache: "no-cache" });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}.`);
  const html = await libs.marked.parse(await response.text());
  page.innerHTML = libs.DOMPurify.sanitize(html);
  status.textContent = "README loaded.";
} catch (error) {
  status.textContent = error instanceof Error ? error.message : String(error);
  page.textContent = "The README could not be loaded. Open it on GitHub instead.";
}

export {};
