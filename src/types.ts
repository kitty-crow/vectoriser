export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array | Uint8ClampedArray;
}

export interface Options {
  readonly colours?: number;
  readonly alphaLevels?: number;
  readonly alphaThreshold?: number;
  readonly sampleLimit?: number;
  readonly iterations?: number;
  readonly seed?: number;
  readonly title?: string;
  readonly precision?: number;
  readonly crop?: boolean;
}

export interface Result {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
  readonly colours: number;
  readonly alphaLevels: number;
  readonly paths: number;
  readonly rectangles: number;
  readonly visiblePixels: number;
}

export interface Config {
  readonly colours: number;
  readonly alphaLevels: number;
  readonly alphaThreshold: number;
  readonly sampleLimit: number;
  readonly iterations: number;
  readonly seed: number;
  readonly title: string;
  readonly precision: number;
  readonly crop: boolean;
}
