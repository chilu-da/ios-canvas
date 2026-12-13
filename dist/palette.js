// Standard and increased-contrast sRGB accent swatches from Apple's Color HIG.
// They are explicit canvas HEX values, not runtime UIKit dynamic colors.
// https://developer.apple.com/design/human-interface-guidelines/color#System-colors
export const iosColors = [
  {
    "id": "blue",
    "label": "ブルー",
    "light": "#0088FF",
    "dark": "#0091FF",
    "lightHigh": "#1E6EF4",
    "darkHigh": "#5CB8FF"
  },
  {
    "id": "cyan",
    "label": "シアン",
    "light": "#00C0E8",
    "dark": "#3CD3FE",
    "lightHigh": "#007EAE",
    "darkHigh": "#6DD9FF"
  },
  {
    "id": "teal",
    "label": "ティール",
    "light": "#00C3D0",
    "dark": "#00D2E0",
    "lightHigh": "#008198",
    "darkHigh": "#3BDDEC"
  },
  {
    "id": "mint",
    "label": "ミント",
    "light": "#00C8B3",
    "dark": "#00DAC3",
    "lightHigh": "#008575",
    "darkHigh": "#54DFCB"
  },
  {
    "id": "green",
    "label": "グリーン",
    "light": "#34C759",
    "dark": "#30D158",
    "lightHigh": "#008932",
    "darkHigh": "#4AD968"
  },
  {
    "id": "yellow",
    "label": "イエロー",
    "light": "#FFCC00",
    "dark": "#FFD600",
    "lightHigh": "#A16A00",
    "darkHigh": "#FEDF43"
  },
  {
    "id": "orange",
    "label": "オレンジ",
    "light": "#FF8D28",
    "dark": "#FF9230",
    "lightHigh": "#C55300",
    "darkHigh": "#FFA056"
  },
  {
    "id": "red",
    "label": "レッド",
    "light": "#FF383C",
    "dark": "#FF4245",
    "lightHigh": "#E9152D",
    "darkHigh": "#FF6165"
  },
  {
    "id": "pink",
    "label": "ピンク",
    "light": "#FF2D55",
    "dark": "#FF375F",
    "lightHigh": "#E7124D",
    "darkHigh": "#FF8AC4"
  },
  {
    "id": "purple",
    "label": "パープル",
    "light": "#CB30E0",
    "dark": "#DB34F2",
    "lightHigh": "#B02FC2",
    "darkHigh": "#EA8DFF"
  },
  {
    "id": "indigo",
    "label": "インディゴ",
    "light": "#6155F5",
    "dark": "#6D7CFF",
    "lightHigh": "#564ADE",
    "darkHigh": "#A7AAFF"
  },
  {
    "id": "brown",
    "label": "ブラウン",
    "light": "#AC7F5E",
    "dark": "#B78A66",
    "lightHigh": "#956D51",
    "darkHigh": "#DBA679"
  }
];
export const monoColors = [
  {id:'white', label:'ホワイト', hex:'#FFFFFF'},
  {id:'black', label:'ブラック', hex:'#000000'},
];
export const paletteValue = (swatch, tone, contrast) => swatch.hex ?? swatch[tone+(contrast?'High':'')];
export const normalizeHex = value => /^#?[0-9a-f]{6}$/i.test(value.trim()) ? '#'+value.trim().replace('#','').toUpperCase() : null;
