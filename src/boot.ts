type Theme = "light" | "dark";

const key = "vectoriser.theme";
let saved: Theme | null = null;

try {
  const value = localStorage.getItem(key);
  if (value === "light" || value === "dark") saved = value;
} catch {
  saved = null;
}

const theme: Theme = saved ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
document.documentElement.dataset["theme"] = theme;
document.documentElement.style.colorScheme = theme;
