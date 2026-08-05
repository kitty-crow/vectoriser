import { vectorise } from "./index.ts";
import type { Reply, Work } from "./job.ts";

interface Port {
  addEventListener(type: "message", listener: (event: MessageEvent<Work>) => void): void;
  postMessage(message: Reply): void;
}

const port = self as unknown as Port;

port.addEventListener("message", (event: MessageEvent<Work>) => {
  const work = event.data;
  try {
    const result = vectorise({ width: work.width, height: work.height, data: work.data }, work.options);
    port.postMessage({ id: work.id, ok: true, result });
  } catch (error) {
    port.postMessage({
      id: work.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    });
  }
});
