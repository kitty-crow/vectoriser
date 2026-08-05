class Rng {
  #state: number;
  public constructor(seed: number) { this.#state = seed >>> 0 || 0x9e3779b9; }
  public next(): number {
    let x = this.#state;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.#state = x >>> 0;
    return this.#state / 0x100000000;
  }
  public int(max: number): number { return Math.floor(this.next() * max); }
}

const distance = (r: number, g: number, b: number, centres: Uint8Array, at: number): number => {
  const dr = r - (centres[at] ?? 0);
  const dg = g - (centres[at + 1] ?? 0);
  const db = b - (centres[at + 2] ?? 0);
  return dr * dr + dg * dg + db * db;
};

const unique = (rgb: Uint8Array): number => {
  const values = new Set<number>();
  for (let i = 0; i < rgb.length; i += 3) values.add(((rgb[i] ?? 0) << 16) | ((rgb[i + 1] ?? 0) << 8) | (rgb[i + 2] ?? 0));
  return values.size;
};

const sample = (rgb: Uint8Array, limit: number, rng: Rng): Uint8Array => {
  const count = rgb.length / 3;
  if (count <= limit) return rgb;
  const out = new Uint8Array(limit * 3);
  for (let i = 0; i < limit; i += 1) {
    const from = rng.int(count) * 3;
    out.set(rgb.subarray(from, from + 3), i * 3);
  }
  return out;
};

const assign = (rgb: Uint8Array, centres: Uint8Array): Uint16Array => {
  const labels = new Uint16Array(rgb.length / 3);
  const count = centres.length / 3;
  for (let i = 0; i < labels.length; i += 1) {
    const at = i * 3;
    let best = 0;
    let score = Number.POSITIVE_INFINITY;
    for (let k = 0; k < count; k += 1) {
      const value = distance(rgb[at] ?? 0, rgb[at + 1] ?? 0, rgb[at + 2] ?? 0, centres, k * 3);
      if (value < score) { score = value; best = k; }
    }
    labels[i] = best;
  }
  return labels;
};

const seedCentres = (rgb: Uint8Array, count: number, rng: Rng): Uint8Array => {
  const pixels = rgb.length / 3;
  const centres = new Uint8Array(count * 3);
  const first = rng.int(pixels) * 3;
  centres.set(rgb.subarray(first, first + 3), 0);
  const nearest = new Float64Array(pixels).fill(Number.POSITIVE_INFINITY);
  for (let k = 1; k < count; k += 1) {
    let total = 0;
    const previous = (k - 1) * 3;
    for (let i = 0; i < pixels; i += 1) {
      const at = i * 3;
      const value = distance(rgb[at] ?? 0, rgb[at + 1] ?? 0, rgb[at + 2] ?? 0, centres, previous);
      if (value < (nearest[i] ?? Infinity)) nearest[i] = value;
      total += nearest[i] ?? 0;
    }
    let pick = rng.next() * total;
    let chosen = 0;
    for (let i = 0; i < pixels; i += 1) {
      pick -= nearest[i] ?? 0;
      if (pick <= 0) { chosen = i; break; }
    }
    centres.set(rgb.subarray(chosen * 3, chosen * 3 + 3), k * 3);
  }
  return centres;
};

export interface Palette { readonly colours: Uint8Array; readonly labels: Uint16Array; readonly count: number; }

export const quantise = (rgb: Uint8Array, requested: number, limit: number, iterations: number, seed: number): Palette => {
  if (rgb.length === 0) throw new Error("The image has no visible pixels.");
  const rng = new Rng(seed);
  const training = sample(rgb, limit, rng);
  const count = Math.max(1, Math.min(requested, unique(training), training.length / 3));
  let centres = seedCentres(training, count, rng);
  for (let pass = 0; pass < iterations; pass += 1) {
    const labels = assign(training, centres);
    const sums = new Float64Array(count * 3);
    const sizes = new Uint32Array(count);
    for (let i = 0; i < labels.length; i += 1) {
      const label = labels[i] ?? 0;
      const at = i * 3;
      sizes[label] = (sizes[label] ?? 0) + 1;
      sums[label * 3] = (sums[label * 3] ?? 0) + (training[at] ?? 0);
      sums[label * 3 + 1] = (sums[label * 3 + 1] ?? 0) + (training[at + 1] ?? 0);
      sums[label * 3 + 2] = (sums[label * 3 + 2] ?? 0) + (training[at + 2] ?? 0);
    }
    const next = centres.slice();
    for (let k = 0; k < count; k += 1) {
      const size = sizes[k] ?? 0;
      if (size === 0) continue;
      next[k * 3] = Math.round((sums[k * 3] ?? 0) / size);
      next[k * 3 + 1] = Math.round((sums[k * 3 + 1] ?? 0) / size);
      next[k * 3 + 2] = Math.round((sums[k * 3 + 2] ?? 0) / size);
    }
    centres = next;
  }
  return { colours: centres, labels: assign(rgb, centres), count };
};
