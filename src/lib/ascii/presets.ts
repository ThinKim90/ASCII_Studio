export type QualityLevel = "low" | "mid" | "high";
export type ToneMode = "mono" | "inverted" | "color";

export interface CharacterPreset {
  id: string;
  label: string;
  characters: string;
  description: string;
}

export const CHARACTER_PRESETS: CharacterPreset[] = [
  {
    id: "default",
    label: "Monochrome Dense",
    characters: "@%#*+=-:. ",
    description: "고전 CRT 스타일의 고밀도 문자 구성",
  },
  {
    id: "retro",
    label: "Retro Block",
    characters: "█▓▒░-. ",
    description: "블록 문자를 활용한 레트로 감성",
  },
  {
    id: "sparse",
    label: "Sparse Matrix",
    characters: "#&%*;:,. ",
    description: "드문 문자 배치로 질감 강조",
  },
];

export interface ColorPalette {
  id: string;
  label: string;
  description: string;
  foreground: string;
  invertedForeground: string;
  background: string;
}

export interface ResolvedPalette {
  id: string;
  foreground: string;
  invertedForeground: string;
  background: string;
}

export const DEFAULT_COLOR_PALETTE: ResolvedPalette = {
  id: "none",
  foreground: "#f3f4f6",
  invertedForeground: "#1a1a1a",
  background: "#020509",
};

export const COLOR_PRESETS: ColorPalette[] = [
  {
    id: "none",
    label: "선택 안 함",
    description: "별도 색상 없이 모드에 따라 흑백/반전/컬러를 표시합니다.",
    foreground: DEFAULT_COLOR_PALETTE.foreground,
    invertedForeground: DEFAULT_COLOR_PALETTE.invertedForeground,
    background: DEFAULT_COLOR_PALETTE.background,
  },
  {
    id: "retro-green",
    label: "Retro Green",
    description: "기본 CRT 스타일의 초록색 톤",
    foreground: "#3bff99",
    invertedForeground: "#d6ffe9",
    background: "#020509",
  },
  {
    id: "amber",
    label: "Amber Terminal",
    description: "주황빛 레트로 단색 팔레트",
    foreground: "#ffb347",
    invertedForeground: "#ffe7c4",
    background: "#120800",
  },
  {
    id: "ice-blue",
    label: "Ice Blue",
    description: "푸른빛 사이버 감성 팔레트",
    foreground: "#9cd8ff",
    invertedForeground: "#eef7ff",
    background: "#03121c",
  },
  {
    id: "violet",
    label: "Violet Glow",
    description: "보랏빛 네온 톤",
    foreground: "#d6a2ff",
    invertedForeground: "#f3e5ff",
    background: "#0c0314",
  },
];

export interface ConversionOptions {
  paletteId: string;
  customCharacters?: string;
  colorPaletteId: string;
  toneMode: ToneMode;
  quality: QualityLevel;
  brightnessOffset: number; // -50 ~ 50
  gamma: number; // 0.5 ~ 2.5
}

export interface ColorCell {
  char: string;
  color: string;
}

export interface ConversionResultFrame {
  ascii: string[];
  width: number;
  height: number;
  toneMode: ToneMode;
  palette: ResolvedPalette;
  colorized?: ColorCell[][];
}

export interface ConversionResult {
  frames: ConversionResultFrame[];
  frameDelay?: number;
  format: "image" | "gif";
  warnings: string[];
}

export function resolveCharacters(
  options: ConversionOptions,
): { id: string; characters: string } {
  if (options.customCharacters?.trim()) {
    return {
      id: "custom",
      characters: options.customCharacters.trim(),
    };
  }

  const preset =
    CHARACTER_PRESETS.find((item) => item.id === options.paletteId) ??
    CHARACTER_PRESETS[0];

  return {
    id: preset.id,
    characters: preset.characters,
  };
}

export function resolveColorPalette(options: ConversionOptions): ResolvedPalette {
  const palette =
    COLOR_PRESETS.find((item) => item.id === options.colorPaletteId) ??
    COLOR_PRESETS[0];

  if (palette.id === "none") {
    return DEFAULT_COLOR_PALETTE;
  }

  return {
    id: palette.id,
    foreground: palette.foreground,
    invertedForeground: palette.invertedForeground,
    background: palette.background,
  };
}
