import type { Options, Result } from "./types.ts";

export interface Work {
  readonly id: string;
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
  readonly options: Options;
}

export type Reply =
  | { readonly id: string; readonly ok: true; readonly result: Result }
  | { readonly id: string; readonly ok: false; readonly error: string };
