const source = new URL("../version.json", import.meta.url);

const load = async (): Promise<void> => {
  const nodes = document.querySelectorAll<HTMLElement>("[data-version]");
  if (nodes.length === 0) return;

  try {
    const response = await fetch(source, { cache: "no-cache" });
    if (!response.ok) throw new Error(`Version request failed with ${response.status}.`);
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) throw new Error("Version file is invalid.");
    const version = (data as Record<string, unknown>)["version"];
    if (typeof version !== "string" || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error("Version file is invalid.");
    nodes.forEach(node => { node.textContent = `v${version}`; });
  } catch {
    nodes.forEach(node => { node.textContent = "v?"; });
  }
};

void load();

export {};
