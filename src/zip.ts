const table = (() => {
  const out = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    out[n] = c >>> 0;
  }
  return out;
})();

const crc32 = (data: Uint8Array): number => {
  let c = 0xffffffff;
  for (const byte of data) c = (table[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const put16 = (out: number[], value: number): void => {
  out.push(value & 0xff, (value >>> 8) & 0xff);
};

const put32 = (out: number[], value: number): void => {
  put16(out, value & 0xffff);
  put16(out, value >>> 16);
};

export interface ZipFile {
  readonly name: string;
  readonly data: Uint8Array;
}

export const storeZip = (files: readonly ZipFile[]): Uint8Array => {
  if (files.length > 0xffff) throw new Error("ZIP archives are limited to 65,535 files.");

  const encoder = new TextEncoder();
  const local: number[] = [];
  const central: number[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);

    put32(local, 0x04034b50);
    put16(local, 20);
    put16(local, 0x0800);
    put16(local, 0);
    put16(local, 0);
    put16(local, 0);
    put32(local, crc);
    put32(local, file.data.length);
    put32(local, file.data.length);
    put16(local, name.length);
    put16(local, 0);
    local.push(...name, ...file.data);

    put32(central, 0x02014b50);
    put16(central, 20);
    put16(central, 20);
    put16(central, 0x0800);
    put16(central, 0);
    put16(central, 0);
    put16(central, 0);
    put32(central, crc);
    put32(central, file.data.length);
    put32(central, file.data.length);
    put16(central, name.length);
    put16(central, 0);
    put16(central, 0);
    put16(central, 0);
    put16(central, 0);
    put32(central, 0);
    put32(central, offset);
    central.push(...name);

    offset = local.length;
  }

  const centralOffset = local.length;
  const out = [...local, ...central];
  put32(out, 0x06054b50);
  put16(out, 0);
  put16(out, 0);
  put16(out, files.length);
  put16(out, files.length);
  put32(out, central.length);
  put32(out, centralOffset);
  put16(out, 0);
  return Uint8Array.from(out);
};
