const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (data: Uint8Array): number => {
  let c = 0xffffffff;
  for (const byte of data) c = (crcTable[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const push16 = (out: number[], value: number): void => { out.push(value & 0xff, (value >>> 8) & 0xff); };
const push32 = (out: number[], value: number): void => { push16(out, value & 0xffff); push16(out, value >>> 16); };

export interface ZipFile { readonly name: string; readonly data: Uint8Array; }

export const storeZip = (files: readonly ZipFile[]): Uint8Array => {
  const encoder = new TextEncoder();
  const local: number[] = [];
  const central: number[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    push32(local, 0x04034b50); push16(local, 20); push16(local, 0); push16(local, 0); push16(local, 0); push16(local, 0);
    push32(local, crc); push32(local, file.data.length); push32(local, file.data.length); push16(local, name.length); push16(local, 0);
    local.push(...name, ...file.data);
    push32(central, 0x02014b50); push16(central, 20); push16(central, 20); push16(central, 0); push16(central, 0); push16(central, 0); push16(central, 0);
    push32(central, crc); push32(central, file.data.length); push32(central, file.data.length); push16(central, name.length); push16(central, 0); push16(central, 0); push16(central, 0); push16(central, 0); push32(central, 0); push32(central, offset);
    central.push(...name);
    offset = local.length;
  }
  const centralOffset = local.length;
  const out = [...local, ...central];
  push32(out, 0x06054b50); push16(out, 0); push16(out, 0); push16(out, files.length); push16(out, files.length); push32(out, central.length); push32(out, centralOffset); push16(out, 0);
  return Uint8Array.from(out);
};
