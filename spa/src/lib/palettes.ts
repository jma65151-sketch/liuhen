export type RGB = readonly [number, number, number];

export type Palette = {
  id: string;
  name: string;
  bg: RGB;
  stops: readonly RGB[];
};

export const PALETTES: readonly Palette[] = [
  {
    id: "paper",
    name: "素纸",
    bg: [10, 10, 11],
    stops: [
      [244, 241, 232],
      [196, 184, 162],
      [132, 148, 150],
      [228, 220, 204],
    ],
  },
  {
    id: "tide",
    name: "潮汐",
    bg: [6, 12, 16],
    stops: [
      [232, 246, 242],
      [126, 206, 196],
      [52, 122, 138],
      [186, 220, 214],
    ],
  },
  {
    id: "dusk",
    name: "晚霞",
    bg: [14, 9, 9],
    stops: [
      [250, 228, 214],
      [224, 126, 96],
      [156, 64, 62],
      [236, 196, 176],
    ],
  },
  {
    id: "frost",
    name: "霜蓝",
    bg: [8, 11, 16],
    stops: [
      [236, 242, 248],
      [148, 176, 206],
      [78, 108, 142],
      [210, 220, 230],
    ],
  },
  {
    id: "cinnabar",
    name: "朱砂",
    bg: [12, 8, 7],
    stops: [
      [248, 228, 206],
      [214, 92, 58],
      [122, 42, 36],
      [232, 176, 132],
    ],
  },
];

export function getPalette(id: string): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0]!;
}

export function colorAt(stops: readonly RGB[], t: number): RGB {
  const n = stops.length;
  const wrapped = ((t % 1) + 1) % 1;
  const x = wrapped * n;
  const i = Math.floor(x) % n;
  const f = x - Math.floor(x);
  const a = stops[i]!;
  const b = stops[(i + 1) % n]!;
  return [
    a[0] + (b[0] - a[0]) * f,
    a[1] + (b[1] - a[1]) * f,
    a[2] + (b[2] - a[2]) * f,
  ];
}

export function seedHex(seed: number): string {
  return (seed >>> 0).toString(16).padStart(8, "0").slice(0, 6).toUpperCase();
}

export function randomSeed(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0]! || 1;
}
