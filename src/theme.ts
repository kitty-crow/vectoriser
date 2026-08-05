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
const colours: Record<Theme, string> = {
  light: "#f5f6fb",
  dark: "#10111b"
};
const kofiNodes = [
  ".floatingchat-container-wrap",
  ".floatingchat-container-wrap-mobi",
  ".floating-chat-kofi-popup-iframe",
  ".floating-chat-kofi-popup-iframe-mobi",
  ".floating-chat-kofi-popup-iframe-closer",
  ".floating-chat-kofi-popup-iframe-closer-mobi"
].join(",");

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
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach(button => {
    const dark = theme === "dark";
    button.dataset["themeState"] = theme;
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", `Use ${dark ? "light" : "dark"} theme`);

    const label = button.querySelector<HTMLElement>("[data-theme-label]");
    if (!label) return;
    label.textContent = dark ? "🌙" : "☀️";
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

const addFooterKofi = (): void => {
  const host = document.querySelector<HTMLElement>(".footer__links");
  if (!host) return;
  if (host.querySelector(".kofi-footer-link")) return;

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
  const z = Number.isFinite(parsed) ? Math.max(0, parsed - 1) : 49;

  document.documentElement.style.setProperty("--kofi-top", `${top}px`);
  document.documentElement.style.setProperty("--kofi-z", String(z));
};

const queueKofi = (): void => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(placeKofi);
};

const drawKofi = (): void => {
  document.querySelectorAll(kofiNodes).forEach(node => node.remove());
  window.kofiWidgetOverlay?.draw("kittycrow", {
    type: "floating-chat",
    "floating-chat.donateButton.text": wide.matches ? "Buy me a coffee?" : "",
    "floating-chat.donateButton.background-color": "#5bc0de",
    "floating-chat.donateButton.text-color": "#323842"
  });
  queueKofi();
};

const initKofi = (): void => {
  if (!document.querySelector(".header")) return;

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
  document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]").forEach(button => {
    button.addEventListener("click", toggle);
  });
  initKofi();
});

media.addEventListener("change", () => {
  if (saved()) return;
  apply(active());
});

export {};
