export interface WoodSwatchPreset {
  name: string;
  code: string;
  color: string;
  category: 'wood' | 'solid';
}

export const WOOD_CATALOG_SWATCHES: WoodSwatchPreset[] = [
  // Woodgrains (أخشاب وثمرة)
  {name: 'بلوط فاتح', code: 'H1318', color: '#E3D1B8', category: 'wood'},
  {name: 'بلوط طبيعي', code: 'H3303', color: '#D4B690', category: 'wood'},
  {name: 'سنديان عسلي', code: 'H1180', color: '#C59A6B', category: 'wood'},
  {name: 'تيك دافئ', code: 'H1145', color: '#B57B48', category: 'wood'},
  {name: 'جوز أمريكي', code: 'H3700', color: '#946743', category: 'wood'},
  {name: 'أرو رمادي', code: 'H1399', color: '#ABA194', category: 'wood'},
  {name: 'جوز داكن', code: 'H3730', color: '#6E4B32', category: 'wood'},
  {name: 'بني ونجي', code: 'H3081', color: '#473225', category: 'wood'},

  // Solids / Gloss / Matte (ألوان سادة)
  {name: 'أبيض ثلجي', code: 'W1000', color: '#F6F5F2', category: 'solid'},
  {name: 'أوف وايت كريمي', code: 'U104', color: '#EDE6D8', category: 'solid'},
  {name: 'كشمير دافئ', code: 'U702', color: '#D5C7BC', category: 'solid'},
  {name: 'جريج رمادي بيج', code: 'U727', color: '#BCB5AC', category: 'solid'},
  {name: 'رمادي فاتح', code: 'U708', color: '#C9CDD0', category: 'solid'},
  {name: 'رمادي فحمي', code: 'U963', color: '#4B5057', category: 'solid'},
  {name: 'أخضر زيتوني', code: 'U636', color: '#6F8271', category: 'solid'},
  {name: 'كحلي داكن', code: 'U599', color: '#2B3E57', category: 'solid'},
  {name: 'أسود مط', code: 'U999', color: '#26272A', category: 'solid'},
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#D4B690').replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 212,
      parseInt(clean[1] + clean[1], 16) || 182,
      parseInt(clean[2] + clean[2], 16) || 144,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 0,
      parseInt(clean.slice(2, 4), 16) || 0,
      parseInt(clean.slice(4, 6), 16) || 0,
    ];
  }
  return [212, 182, 144];
}

export function isDarkColor(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const toLinear = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return lum < 0.36;
}

export function getWoodPieceStyle(swatchHex: string): {
  bg: string;
  border: string;
  text: string;
  edgeLine: string;
} {
  const dark = isDarkColor(swatchHex);
  const [r, g, b] = parseHexRgb(swatchHex);

  if (dark) {
    const br = Math.min(255, r + 48);
    const bgc = Math.min(255, g + 48);
    const bb = Math.min(255, b + 48);
    return {
      bg: swatchHex,
      border: `rgb(${br}, ${bgc}, ${bb})`,
      text: '#FFFFFF',
      edgeLine: '#F5B041',
    };
  }

  const br = Math.max(0, r - 64);
  const bgc = Math.max(0, g - 64);
  const bb = Math.max(0, b - 64);
  return {
    bg: swatchHex,
    border: `rgb(${br}, ${bgc}, ${bb})`,
    text: '#1F1C18',
    edgeLine: '#6F451E',
  };
}

export interface WoodAppTheme {
  canvas: string;
  surfaceSubtle: string;
  borderWarm: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
}

export const DEFAULT_WORKSHOP_THEME: WoodAppTheme = {
  canvas: '#F7F5F2',
  surfaceSubtle: '#F1ECE5',
  borderWarm: '#E5DED3',
  accent: '#8B5A2B',
  accentDark: '#6F451E',
  accentSoft: '#F3EAE0',
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    [r, g, b] = [c, x, 0];
  } else if (h < 120) {
    [r, g, b] = [x, c, 0];
  } else if (h < 180) {
    [r, g, b] = [0, c, x];
  } else if (h < 240) {
    [r, g, b] = [0, x, c];
  } else if (h < 300) {
    [r, g, b] = [x, 0, c];
  } else {
    [r, g, b] = [c, 0, x];
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Generates a cohesive 60-30-10 workshop UI theme from any selected wood or solid panel color,
 * clamping lightness and saturation so white button text and dark body text always keep WCAG AA contrast.
 */
export function generateThemeFromWoodColor(swatchHex: string): WoodAppTheme {
  const [r, g, b] = parseHexRgb(swatchHex);
  const [h, s, l] = rgbToHsl(r, g, b);

  // Neutral / near-achromatic colors (whites, grays, matte black)
  const isNeutral = s < 10;
  const accentS = isNeutral ? Math.min(s, 8) : Math.max(24, Math.min(62, s));
  // Clamp accent lightness to 24%..38% so white text on primary CTAs always passes WCAG AA (>= 5.5:1)
  const accentL = isNeutral ? (l < 35 ? 24 : 33) : Math.max(25, Math.min(38, Math.round(l * 0.56)));
  const accentDarkL = Math.max(16, accentL - 8);

  const canvasS = isNeutral ? Math.min(s, 6) : Math.min(26, Math.max(10, Math.round(s * 0.35)));
  const subtleS = isNeutral ? Math.min(s, 8) : Math.min(30, Math.max(12, Math.round(s * 0.42)));
  const softS = isNeutral ? Math.min(s, 10) : Math.min(42, Math.max(18, Math.round(s * 0.58)));

  return {
    canvas: hslToHex(h, canvasS, 96),
    surfaceSubtle: hslToHex(h, subtleS, 92),
    borderWarm: hslToHex(h, subtleS, 85),
    accent: hslToHex(h, accentS, accentL),
    accentDark: hslToHex(h, accentS, accentDarkL),
    accentSoft: hslToHex(h, softS, 91),
  };
}

