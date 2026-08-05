interface Marked {
  parse(src: string): string | Promise<string>;
}

interface Purify {
  sanitize(src: string): string;
}

interface Highlight {
  highlightElement(node: HTMLElement): void;
}

const content = document.querySelector<HTMLElement>("#readme-content");
const status = document.querySelector<HTMLElement>("#readme-status");
if (!content || !status) throw new Error("README page is incomplete.");

const win = window as unknown as {
  readonly marked?: Marked;
  readonly DOMPurify?: Purify;
  readonly hljs?: Highlight;
};

const repo = "https://github.com/kitty-crow/vectoriser";
const raw = "https://raw.githubusercontent.com/kitty-crow/vectoriser/main/README.md";

try {
  const response = await fetch(raw, { cache: "no-cache" });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}.`);
  if (!win.marked || !win.DOMPurify || !win.hljs) throw new Error("README renderer did not load.");
  const html = await win.marked.parse(await response.text());
  content.innerHTML = win.DOMPurify.sanitize(html);
  content.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(link => {
    const href = link.getAttribute("href") ?? "";
    if (!href || href.startsWith("#")) return;
    link.href = new URL(href, `${repo}/blob/main/`).href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
  content.querySelectorAll<HTMLImageElement>("img[src]").forEach(image => {
    const src = image.getAttribute("src") ?? "";
    if (src) image.src = new URL(src, "https://raw.githubusercontent.com/kitty-crow/vectoriser/main/").href;
  });
  content.querySelectorAll<HTMLElement>("pre code").forEach(node => win.hljs?.highlightElement(node));
  status.textContent = "README loaded.";
} catch (error) {
  status.textContent = error instanceof Error ? error.message : String(error);
  content.innerHTML = `<p>Open the <a href="${repo}/blob/main/README.md">README on GitHub</a>.</p>`;
}

export {};
