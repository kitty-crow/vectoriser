import type { Reply, Work } from "./job.ts";
import type { Options, Result } from "./types.ts";
import { storeZip } from "./zip.ts";

type State = "ready" | "working" | "done" | "error";

interface Item {
  readonly id: string;
  readonly file: File;
  readonly sourceUrl: string;
  state: State;
  width?: number;
  height?: number;
  result?: Result;
  resultUrl?: string;
  error?: string;
}

const items: Item[] = [];
const pending = new Map<string, { readonly resolve: (result: Result) => void; readonly reject: (error: Error) => void }>();
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
const get = <T extends HTMLElement>(id: string): T => {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing #${id}`);
  return node as T;
};

const files = get<HTMLInputElement>("files");
const drop = get<HTMLButtonElement>("drop");
const queue = get<HTMLElement>("queue");
const count = get<HTMLElement>("file-count");
const run = get<HTMLButtonElement>("run");
const zip = get<HTMLButtonElement>("zip");
const clear = get<HTMLButtonElement>("clear");
const url = get<HTMLInputElement>("url");
const urlError = get<HTMLElement>("url-error");
const dropText = get<HTMLElement>("drop-text");

const bytes = (size: number): string => {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const svgName = (file: File): string => `${file.name.replace(/\.png$/i, "")}.svg`;

const save = (name: string, blob: Blob): void => {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1_000);
};

const option = (): Options => ({
  colours: Number(get<HTMLInputElement>("colours").value),
  alphaLevels: Number(get<HTMLInputElement>("alpha").value),
  alphaThreshold: Number(get<HTMLInputElement>("threshold").value),
  crop: get<HTMLInputElement>("crop").checked
});

const decode = async (file: File): Promise<{ readonly width: number; readonly height: number; readonly data: Uint8Array }> => {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable.");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = new Uint8Array(image.data.length);
  data.set(image.data);
  return { width: image.width, height: image.height, data };
};

const work = (job: Work): Promise<Result> => new Promise((resolve, reject) => {
  pending.set(job.id, { resolve, reject });
  worker.postMessage(job);
});

worker.addEventListener("message", (event: MessageEvent<Reply>) => {
  const reply = event.data;
  const task = pending.get(reply.id);
  if (!task) return;
  pending.delete(reply.id);
  if (reply.ok) task.resolve(reply.result);
  else task.reject(new Error(reply.error));
});

worker.addEventListener("error", event => {
  const error = new Error(event.message || "Vectorisation worker failed.");
  for (const task of pending.values()) task.reject(error);
  pending.clear();
});

const inspect = async (item: Item): Promise<void> => {
  try {
    const bitmap = await createImageBitmap(item.file);
    item.width = bitmap.width;
    item.height = bitmap.height;
    bitmap.close();
  } catch (error) {
    item.state = "error";
    item.error = error instanceof Error ? error.message : String(error);
  }
  render();
};

const accepted = (file: File): boolean => file.type === "image/png" || file.name.toLowerCase().endsWith(".png");

const add = (input: readonly File[]): void => {
  const rejected = input.filter(file => !accepted(file));
  if (rejected.length > 0) urlError.textContent = "Only PNG files are accepted.";
  else urlError.textContent = "";

  for (const file of input) {
    if (!accepted(file)) continue;
    const item: Item = {
      id: crypto.randomUUID(),
      file,
      sourceUrl: URL.createObjectURL(file),
      state: "ready"
    };
    items.push(item);
    void inspect(item);
  }
  render();
};

const clean = (item: Item): void => {
  URL.revokeObjectURL(item.sourceUrl);
  if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
};

const remove = (id: string): void => {
  const at = items.findIndex(item => item.id === id);
  if (at < 0) return;
  const item = items[at];
  if (!item || item.state === "working") return;
  clean(item);
  items.splice(at, 1);
  render();
};

const clearAll = (): void => {
  if (items.some(item => item.state === "working")) return;
  items.forEach(clean);
  items.length = 0;
  files.value = "";
  render();
};

const button = (text: string, cls: string, action: () => void): HTMLButtonElement => {
  const node = document.createElement("button");
  node.type = "button";
  node.className = cls;
  node.textContent = text;
  node.addEventListener("click", action);
  return node;
};

const card = (item: Item): HTMLElement => {
  const node = document.createElement("article");
  node.className = `file file--${item.state}`;

  const preview = document.createElement("img");
  preview.className = "file__thumb";
  preview.src = item.resultUrl ?? item.sourceUrl;
  preview.alt = "";

  const body = document.createElement("div");
  body.className = "file__body";
  const name = document.createElement("strong");
  name.textContent = item.file.name;
  name.title = item.file.name;
  const meta = document.createElement("small");
  const dimensions = item.width && item.height ? `${item.width} × ${item.height}` : "Reading dimensions";
  meta.textContent = `${dimensions} · ${bytes(item.file.size)}`;
  const state = document.createElement("span");
  state.className = "file__state";
  state.textContent = item.error ?? ({ ready: "Ready", working: "Vectorising…", done: "Done", error: "Error" }[item.state]);
  body.append(name, meta, state);

  const actions = document.createElement("div");
  actions.className = "file__actions";
  if (item.result) {
    const result = item.result;
    const info = document.createElement("small");
    info.textContent = `${result.width} × ${result.height} · ${result.colours} colours · ${result.paths} paths · ${bytes(new Blob([result.svg]).size)}`;
    body.append(info);
    actions.append(button("Download", "button button--small button--primary", () => {
      save(svgName(item.file), new Blob([result.svg], { type: "image/svg+xml" }));
    }));
  }
  const removeButton = button("Remove", "button button--small button--quiet", () => remove(item.id));
  removeButton.disabled = item.state === "working";
  actions.append(removeButton);
  node.append(preview, body, actions);
  return node;
};

const render = (): void => {
  queue.replaceChildren(...items.map(card));
  queue.hidden = items.length === 0;
  count.textContent = items.length === 0 ? "No files selected" : `${items.length} file${items.length === 1 ? "" : "s"} selected`;
  drop.classList.toggle("drop--loaded", items.length > 0);
  dropText.textContent = items.length > 0 ? "Add more PNG files" : "Drop PNG files here";
  const working = items.some(item => item.state === "working");
  run.disabled = items.length === 0 || working;
  zip.disabled = working || !items.some(item => item.result);
  clear.disabled = items.length === 0 || working;
};

const process = async (): Promise<void> => {
  for (const item of items) {
    item.state = "working";
    delete item.error;
    delete item.result;
    if (item.resultUrl) {
      URL.revokeObjectURL(item.resultUrl);
      delete item.resultUrl;
    }
    render();

    try {
      const image = await decode(item.file);
      const result = await work({
        id: item.id,
        width: image.width,
        height: image.height,
        data: image.data,
        options: { ...option(), title: item.file.name }
      });
      item.result = result;
      item.resultUrl = URL.createObjectURL(new Blob([result.svg], { type: "image/svg+xml" }));
      item.state = "done";
    } catch (error) {
      item.state = "error";
      item.error = error instanceof Error ? error.message : String(error);
    }
    render();
  }
};

files.addEventListener("change", () => add([...(files.files ?? [])]));
drop.addEventListener("click", () => files.click());
drop.addEventListener("dragover", event => {
  event.preventDefault();
  drop.classList.add("drop--over");
});
drop.addEventListener("dragleave", () => drop.classList.remove("drop--over"));
drop.addEventListener("drop", event => {
  event.preventDefault();
  drop.classList.remove("drop--over");
  add([...(event.dataTransfer?.files ?? [])]);
});
document.addEventListener("paste", event => {
  const pasted = [...(event.clipboardData?.files ?? [])];
  if (pasted.length > 0) add(pasted);
});
get<HTMLButtonElement>("fetch").addEventListener("click", async () => {
  const value = url.value.trim();
  if (!value) return;
  urlError.textContent = "";
  try {
    const response = await fetch(value);
    if (!response.ok) throw new Error(`Request failed with ${response.status}.`);
    const blob = await response.blob();
    const path = new URL(value).pathname.split("/").pop() || "remote.png";
    const name = path.toLowerCase().endsWith(".png") ? path : `${path}.png`;
    add([new File([blob], name, { type: blob.type || "image/png" })]);
    url.value = "";
  } catch (error) {
    urlError.textContent = error instanceof Error ? error.message : String(error);
  }
});
run.addEventListener("click", () => void process());
zip.addEventListener("click", () => {
  const encoder = new TextEncoder();
  const used = new Map<string, number>();
  const packed = items.flatMap(item => {
    if (!item.result) return [];
    const base = svgName(item.file);
    const seen = used.get(base) ?? 0;
    used.set(base, seen + 1);
    const name = seen === 0 ? base : base.replace(/\.svg$/i, `-${seen + 1}.svg`);
    return [{ name, data: encoder.encode(item.result.svg) }];
  });
  const stored = storeZip(packed);
  const copy = new Uint8Array(stored.length);
  copy.set(stored);
  save("vectorised-svg.zip", new Blob([copy.buffer], { type: "application/zip" }));
});
clear.addEventListener("click", clearAll);
addEventListener("beforeunload", () => items.forEach(clean));
render();
