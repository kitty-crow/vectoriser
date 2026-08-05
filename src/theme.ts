type Theme = "light" | "dark";

type Kofi = Readonly<{
  draw: (name: string, cfg: Readonly<Record<string, string>>) => void;
}>;

declare global {
  interface Window {
    kofiWidgetOverlay?: Kofi;
  }
}

const key = "vectoriser.theme";
const media = matchMedia("(prefers-color-scheme: dark)");
const wide = matchMedia("(min-width: 721px)");
const kofiSrc = "https://storage.ko-fi.com/cdn/scripts/overlay-widget.js";
const kofiPage = "https://ko-fi.com/kittycrow";
const kofiIcon = "https://storage.ko-fi.com/cdn/cup-border.png";
const colours: Record<Theme, string> = { light: "#f5f6fb", dark: "#10111b" };
const kofiNodes = [
  ".floatingchat-container-wrap",
  ".floatingchat-container-wrap-mobi",
  ".floating-chat-kofi-popup-iframe",
  ".floating-chat-kofi-popup-iframe-mobi",
  ".floating-chat-kofi-popup-iframe-closer",
  ".floating-chat-kofi-popup-iframe-closer-mobi"
].join(",");

const kofiCss = `
.floatingchat-container-wrap,.floatingchat-container-wrap-mobi{position:fixed!important;top:var(--kofi-top,76px)!important;right:16px!important;bottom:auto!important;left:auto!important;width:230px!important;max-width:calc(100vw - 32px)!important;overflow:visible!important;transform:none!important;z-index:var(--kofi-z,49)!important}
.floatingchat-container-wrap>iframe,.floatingchat-container-wrap-mobi>iframe{position:static!important;inset:auto!important;display:block!important;width:230px!important;max-width:none!important;margin:0!important;transform:none!important}
.floating-chat-kofi-popup-iframe,.floating-chat-kofi-popup-iframe-mobi,.floating-chat-kofi-popup-iframe-closer,.floating-chat-kofi-popup-iframe-closer-mobi{right:16px!important;left:auto!important;max-width:calc(100vw - 32px)!important;z-index:var(--kofi-z,49)!important}
.kofi-footer-link{display:inline-flex;align-items:center;gap:.35rem}.kofi-footer-link>img{display:block;width:1.05rem;height:1.05rem;flex:0 0 auto;object-fit:contain}
@media(max-width:720px){.floatingchat-container-wrap,.floatingchat-container-wrap-mobi{position:fixed!important;width:56px!important;min-width:56px!important;max-width:56px!important;height:56px!important;min-height:56px!important;max-height:56px!important;aspect-ratio:1/1!important;flex:0 0 56px!important;padding:0!important;overflow:hidden!important;border:0!important;border-radius:50%!important;box-sizing:border-box!important;background:#5bc0de!important;box-shadow:0 8px 20px rgb(31 49 56 / 22%)!important;clip-path:circle(50% at 50% 50%)!important;transform:none!important;isolation:isolate}.floatingchat-container-wrap::after,.floatingchat-container-wrap-mobi::after{content:"";position:absolute;inset:0;z-index:2;border-radius:50%;background:#5bc0de url("${kofiIcon}") center/38px auto no-repeat;pointer-events:none}.floatingchat-container-wrap>iframe,.floatingchat-container-wrap-mobi>iframe{position:absolute!important;top:0!important;left:0!important;z-index:1!important;width:230px!important;height:56px!important;min-height:56px!important;max-width:none!important;max-height:56px!important;margin:0!important;transform:none!important;pointer-events:auto!important}}
`;

let frame = 0;

const saved = (): Theme | null => {
  try {
    const value = localStorage.getItem(key);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

const active = (): Theme => saved() ?? (media.matches ? "dark" : "light");

const controls = (theme: Theme): void => {
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach(btn => {
    const dark = theme === "dark";
    btn.dataset["themeState"] = theme;
    btn.setAttribute("aria-pressed", String(dark));
    btn.setAttribute("aria-label", `Use ${dark ? "light" : "dark"} theme`);
    const label = btn.querySelector<HTMLElement>("[data-theme-label]");
    if (label) label.textContent = dark ? "🌙" : "☀️";
  });
};

const apply = (theme: Theme): void => {
  document.documentElement.dataset["theme"] = theme;
  document.documentElement.style.colorScheme = theme;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = colours[theme];
  controls(theme);
};

const toggle = (): void => {
  const next: Theme = active() === "dark" ? "light" : "dark";
  try {
    localStorage.setItem(key, next);
  } catch {
    console.warn("Theme preference could not be saved.");
  }
  apply(next);
};

const addKofiCss = (): void => {
  if (document.getElementById("kofi-site-style")) return;
  const style = document.createElement("style");
  style.id = "kofi-site-style";
  style.textContent = kofiCss;
  document.head.appendChild(style);
};

const addFooterKofi = (): void => {
  const host = document.querySelector<HTMLElement>(".footer__links");
  if (!host || host.querySelector(".kofi-footer-link")) return;
  host.append(" · ");
  const link = document.createElement("a");
  link.className = "kofi-footer-link";
  link.href = kofiPage;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const icon = document.createElement("img");
  icon.src = kofiIcon;
  icon.alt = "";
  link.append(icon, "Buy me a coffee");
  host.append(link);
};

const placeKofi = (): void => {
  const head = document.querySelector<HTMLElement>(".header");
  if (!head) return;
  const top = Math.max(12, Math.ceil(head.getBoundingClientRect().bottom + 12));
  const parsed = Number.parseInt(getComputedStyle(head).zIndex, 10);
  document.documentElement.style.setProperty("--kofi-top", `${top}px`);
  document.documentElement.style.setProperty("--kofi-z", String(Number.isFinite(parsed) ? Math.max(0, parsed - 1) : 49));
};

const queueKofi = (): void => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(placeKofi);
};

const drawKofi = (): void => {
  document.querySelectorAll(kofiNodes).forEach(node => node.remove());
  window.kofiWidgetOverlay?.draw("kittycrow", {
    "type": "floating-chat",
    "floating-chat.donateButton.text": wide.matches ? "Buy me a coffee?" : "",
    "floating-chat.donateButton.background-color": "#5bc0de",
    "floating-chat.donateButton.text-color": "#323842"
  });
  queueKofi();
};

const initKofi = (): void => {
  if (!document.querySelector(".header")) return;
  addKofiCss();
  addFooterKofi();
  queueKofi();
  addEventListener("resize", queueKofi);
  addEventListener("scroll", queueKofi, { passive: true });
  const head = document.querySelector<HTMLElement>(".header");
  if (head) new ResizeObserver(queueKofi).observe(head);
  wide.addEventListener("change", () => requestAnimationFrame(drawKofi));

  if (window.kofiWidgetOverlay) {
    drawKofi();
    return;
  }
  const script = document.createElement("script");
  script.src = kofiSrc;
  script.addEventListener("load", drawKofi, { once: true });
  document.body.appendChild(script);
};

apply(active());
addEventListener("DOMContentLoaded", () => {
  controls(active());
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach(btn => btn.addEventListener("click", toggle));
  initKofi();
});
media.addEventListener("change", () => {
  if (!saved()) apply(active());
});

export {};
