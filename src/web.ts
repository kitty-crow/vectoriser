import { vectorise, type Options, type Result } from "./index.ts";
import { storeZip } from "./zip.ts";

interface Item { readonly file: File; readonly id: string; state: "queued" | "working" | "done" | "error"; result?: Result; error?: string; }
const items: Item[] = [];
const byId = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
};
const fileInput = byId<HTMLInputElement>("files");
const drop = byId<HTMLElement>("drop");
const queue = byId<HTMLElement>("queue");
const run = byId<HTMLButtonElement>("run");
const zip = byId<HTMLButtonElement>("zip");
const url = byId<HTMLInputElement>("url");

const nameOf = (file: File): string => file.name.replace(/\.png$/i, "") + ".svg";
const save = (name: string, blob: Blob): void => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
};
const options = (): Options => ({
  colours: Number(byId<HTMLInputElement>("colours").value),
  alphaLevels: Number(byId<HTMLInputElement>("alpha").value),
  alphaThreshold: Number(byId<HTMLInputElement>("threshold").value)
});
const decode = async (file: File): Promise<ImageData> => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width; canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable.");
  context.drawImage(bitmap, 0, 0); bitmap.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
};
const add = (files: readonly File[]): void => {
  for (const file of files) {
    if (file.type !== "image/png" && !file.name.toLowerCase().endsWith(".png")) continue;
    items.push({ file, id: crypto.randomUUID(), state: "queued" });
  }
  render();
};
const render = (): void => {
  queue.replaceChildren(...items.map(item => {
    const card = document.createElement("article"); card.className = "item";
    const title = document.createElement("strong"); title.textContent = item.file.name;
    const status = document.createElement("span"); status.className = `status ${item.state}`; status.textContent = item.error ?? item.state;
    card.append(title, status);
    if (item.result) {
      const meta = document.createElement("small"); meta.textContent = `${item.result.colours} colours · ${item.result.paths} paths · ${(new Blob([item.result.svg]).size / 1024).toFixed(1)} KB`;
      const button = document.createElement("button"); button.className = "quiet"; button.textContent = "Download SVG";
      button.addEventListener("click", () => save(nameOf(item.file), new Blob([item.result!.svg], { type: "image/svg+xml" })));
      card.append(meta, button);
    }
    return card;
  }));
  run.disabled = items.length === 0 || items.some(item => item.state === "working");
  zip.disabled = !items.some(item => item.result);
  byId<HTMLElement>("step2").classList.toggle("ready", items.length > 0);
};
const process = async (): Promise<void> => {
  for (const item of items) {
    if (item.state === "done") continue;
    item.state = "working"; render();
    try {
      const image = await decode(item.file);
      item.result = vectorise({ width: image.width, height: image.height, data: image.data }, { ...options(), title: item.file.name });
      item.state = "done";
    } catch (error) {
      item.state = "error"; item.error = error instanceof Error ? error.message : String(error);
    }
    render();
    await new Promise(requestAnimationFrame);
  }
};
fileInput.addEventListener("change", () => add([...fileInput.files ?? []]));
drop.addEventListener("click", () => fileInput.click());
drop.addEventListener("dragover", event => { event.preventDefault(); drop.classList.add("over"); });
drop.addEventListener("dragleave", () => drop.classList.remove("over"));
drop.addEventListener("drop", event => { event.preventDefault(); drop.classList.remove("over"); add([...(event.dataTransfer?.files ?? [])]); });
byId<HTMLButtonElement>("fetch").addEventListener("click", async () => {
  const value = url.value.trim();
  if (!value) return;
  try {
    const response = await fetch(value);
    if (!response.ok) throw new Error(`Request failed with ${response.status}.`);
    const blob = await response.blob();
    add([new File([blob], new URL(value).pathname.split("/").pop() || "remote.png", { type: blob.type || "image/png" })]);
  } catch (error) { byId<HTMLElement>("url-error").textContent = error instanceof Error ? error.message : String(error); }
});
run.addEventListener("click", () => { void process(); });
zip.addEventListener("click", () => {
  const encoder = new TextEncoder();
  const files = items.flatMap(item => item.result ? [{ name: nameOf(item.file), data: encoder.encode(item.result.svg) }] : []);
  const bytes = storeZip(files);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  save("vectorised-svg.zip", new Blob([copy.buffer], { type: "application/zip" }));
});
render();
