import sharp from "sharp";
import type {
  ColorCell,
  ConversionOptions,
  ConversionResult,
  ConversionResultFrame,
  QualityLevel,
} from "./presets";
import {
  DEFAULT_COLOR_PALETTE,
  resolveCharacters,
  resolveColorPalette,
} from "./presets";

const QUALITY_TARGET_COLUMNS: Record<QualityLevel, { image: number; gif: number }> = {
  low: { image: 100, gif: 100 },
  mid: { image: 150, gif: 150 },
  high: { image: 200, gif: 200 },
};

const GIF_HEADER = Buffer.from([0x47, 0x49, 0x46]);
const MAX_GIF_FRAMES = 150;
const DEFAULT_GIF_FRAME_DELAY_MS = 100;

/**
 * Monospace 글자의 종횡비를 반영해 세로 해상도를 줄여준다.
 * 값을 너무 높이면 이미지가 눌려 보이고, 너무 낮으면 늘어진다.
 */
const CHARACTER_PIXEL_ASPECT_RATIO = 0.55;

const MIN_ASCII_DIMENSIONS = {
  image: { width: 20, height: 12 },
  gif: { width: 24, height: 18 },
} as const;

export const PLACEHOLDER_FRAME: string[] = [
  "@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
  "@@@ ASCII PIPELINE COMING SOON @@",
  "@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@",
];

function computeTargetDimensions(
  baseWidth: number,
  baseHeight: number,
  quality: QualityLevel,
  mode: "image" | "gif",
): { width: number; height: number } {
  const targetColumns =
    QUALITY_TARGET_COLUMNS[quality]?.[mode] ??
    QUALITY_TARGET_COLUMNS.mid[mode];
  const minDimensions = MIN_ASCII_DIMENSIONS[mode];

  const requestedScale = Math.min(targetColumns / Math.max(baseWidth, 1), 1);
  let targetWidth = Math.round(baseWidth * requestedScale);
  targetWidth = Math.max(
    targetWidth,
    Math.min(minDimensions.width, Math.max(baseWidth, 1)),
  );
  targetWidth = Math.min(targetWidth, Math.max(baseWidth, 1));

  const effectiveScale = targetWidth / Math.max(baseWidth, 1);
  let targetHeight = Math.round(
    baseHeight * effectiveScale * CHARACTER_PIXEL_ASPECT_RATIO,
  );
  targetHeight = Math.max(
    targetHeight,
    Math.min(minDimensions.height, Math.max(baseHeight, 1)),
  );

  return { width: targetWidth, height: targetHeight };
}

function mapPixelsToAscii(
  pixels: Uint8Array,
  width: number,
  height: number,
  characters: string,
  options: ConversionOptions,
): { ascii: string[]; colorized?: ColorCell[][] } {
  if (!characters.length) {
    throw new Error("Character set is empty.");
  }

  const rows: string[] = [];
  const shouldColorize =
    options.toneMode === "color" ||
    (options.colorPaletteId === "none" &&
      (options.toneMode === "mono" || options.toneMode === "inverted"));
  const colorRows: ColorCell[][] | undefined = shouldColorize ? [] : undefined;
  const charCount = characters.length;

  for (let y = 0; y < height; y += 1) {
    let line = "";
    const colorLine: ColorCell[] | undefined = shouldColorize ? [] : undefined;
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx] ?? 0;
      const g = pixels[idx + 1] ?? 0;
      const b = pixels[idx + 2] ?? 0;
      const brightness = (r + g + b) / 3;
      const gamma = Math.max(0.1, Math.min(options.gamma ?? 1, 5));
      const brightnessOffset = Math.max(
        -0.5,
        Math.min((options.brightnessOffset ?? 0) / 100, 0.5),
      );

      let normalized = brightness / 255;
      if (gamma !== 1) {
        normalized = Math.pow(normalized, gamma);
      }
      normalized = Math.min(Math.max(normalized + brightnessOffset, 0), 1);

      let mappedIndex = Math.min(
        Math.round(normalized * (charCount - 1)),
        charCount - 1,
      );
      if (options.toneMode !== "inverted") {
        mappedIndex = Math.max(charCount - 1 - mappedIndex, 0);
      }
      const char = characters[mappedIndex] ?? characters[charCount - 1];
      line += char;

      if (colorLine) {
        let colorValue: string;
        const adjustedGray = Math.round(normalized * 255);
        if (options.toneMode === "color") {
          colorValue = `rgb(${r}, ${g}, ${b})`;
        } else if (options.toneMode === "inverted") {
          const invertedGray = 255 - adjustedGray;
          colorValue = `rgb(${invertedGray}, ${invertedGray}, ${invertedGray})`;
        } else {
          colorValue = `rgb(${adjustedGray}, ${adjustedGray}, ${adjustedGray})`;
        }
        colorLine.push({
          char,
          color: colorValue,
        });
      }
    }

    rows.push(line);
    if (colorRows && colorLine) {
      colorRows.push(colorLine);
    }
  }

  return {
    ascii: rows,
    colorized: colorRows,
  };
}

async function rasterizeImage(
  buffer: Buffer,
  { quality }: ConversionOptions,
  mode: "image" | "gif" = "image",
): Promise<{ pixels: Uint8Array; width: number; height: number }> {
  const image = sharp(buffer).rotate().ensureAlpha();
  const meta = await image.metadata();

  const baseWidth = meta.width ?? 80;
  const baseHeight = meta.height ?? 40;
  const { width: targetWidth, height: targetHeight } =
    computeTargetDimensions(baseWidth, baseHeight, quality, mode);

  const resized = await image
    .resize(targetWidth, targetHeight, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .removeAlpha()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  return {
    pixels: resized.data,
    width: resized.info.width,
    height: resized.info.height,
  };
}

async function convertStaticImage(
  buffer: Buffer,
  options: ConversionOptions,
): Promise<ConversionResultFrame> {
  const { characters } = resolveCharacters(options);
  const palette = resolveColorPalette(options);

  try {
    const { pixels, width, height } = await rasterizeImage(buffer, options);
    const { ascii, colorized } = mapPixelsToAscii(
      pixels,
      width,
      height,
      characters,
      options,
    );

    return {
      ascii,
      colorized,
      width,
      height,
      toneMode: options.toneMode,
      palette,
    };
  } catch (error) {
    console.error("Static image conversion error", error);
    return {
      ascii: PLACEHOLDER_FRAME,
      width: PLACEHOLDER_FRAME[0].length,
      height: PLACEHOLDER_FRAME.length,
      toneMode: "mono",
      palette: DEFAULT_COLOR_PALETTE,
    };
  }
}

export async function convertBuffer(
  buffer: Buffer,
  options: ConversionOptions,
): Promise<ConversionResult> {
  if (isGifBuffer(buffer)) {
    return convertGif(buffer, options);
  }

  const frame = await convertStaticImage(buffer, options);
  return {
    frames: [frame],
    format: "image",
    warnings: [],
  };
}

function isGifBuffer(buffer: Buffer) {
  if (buffer.length < GIF_HEADER.length) {
    return false;
  }
  return buffer.subarray(0, GIF_HEADER.length).equals(GIF_HEADER);
}

async function convertGif(
  buffer: Buffer,
  options: ConversionOptions,
): Promise<ConversionResult> {
  try {
    const animated = sharp(buffer, { animated: true }).ensureAlpha();
    const metadata = await animated.metadata();

    const frameCount = metadata.pages ?? 0;
    const baseWidth = metadata.width ?? 0;
    const baseFrameHeight =
      metadata.pageHeight ??
      (metadata.height && frameCount > 0
        ? Math.max(Math.round(metadata.height / frameCount), 1)
        : metadata.height ?? 0);

    if (!frameCount || !baseWidth || !baseFrameHeight) {
      const fallbackFrame = await convertStaticImage(buffer, options);
      return {
        frames: [fallbackFrame],
        format: "image",
        warnings: ["GIF 메타데이터를 확인할 수 없어 단일 이미지로 처리했습니다."],
      };
    }

    const { width: targetWidth, height: targetHeight } =
      computeTargetDimensions(baseWidth, baseFrameHeight, options.quality, "gif");

    const { data, info } = await animated
      .clone()
      .resize(targetWidth, targetHeight, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .removeAlpha()
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    const resolvedWidth = info.width;
    const resolvedHeight =
      info.pageHeight ??
      (info.height && info.pages
        ? Math.max(Math.round(info.height / info.pages), 1)
        : info.height);
    const channels = info.channels;
    const resolvedFrameCount = info.pages ?? 1;

    if (!resolvedWidth || !resolvedHeight || channels !== 4) {
      const fallbackFrame = await convertStaticImage(buffer, options);
      return {
        frames: [fallbackFrame],
        format: "image",
        warnings: [
          "GIF 프레임을 처리하는 중 예기치 못한 포맷이 감지되어 정적 이미지로 변환했습니다.",
        ],
      };
    }

    const { characters } = resolveCharacters(options);
    const palette = resolveColorPalette(options);
    const frameStride = resolvedWidth * resolvedHeight * channels;
    const limit = Math.min(resolvedFrameCount, MAX_GIF_FRAMES);
    const frames: ConversionResultFrame[] = [];

    for (let index = 0; index < limit; index += 1) {
      const start = index * frameStride;
      const end = start + frameStride;
      const framePixels = data.subarray(start, end);
      const { ascii, colorized } = mapPixelsToAscii(
        framePixels,
        resolvedWidth,
        resolvedHeight,
        characters,
        options,
      );

      frames.push({
        ascii,
        colorized,
        width: resolvedWidth,
        height: resolvedHeight,
        toneMode: options.toneMode,
        palette,
      });
    }

    const warnings: string[] = [];
    if (resolvedFrameCount > MAX_GIF_FRAMES) {
      warnings.push(
        `프레임 수가 ${MAX_GIF_FRAMES}장을 초과해 앞선 ${MAX_GIF_FRAMES}장만 변환했습니다.`,
      );
    }

    let frameDelay: number | undefined;
    if (Array.isArray(metadata.delay) && metadata.delay.length > 0) {
      const delays = metadata.delay.slice(0, limit);
      const firstDelay = delays[0] ?? DEFAULT_GIF_FRAME_DELAY_MS;
      const isUniform = delays.every((value) => value === firstDelay);
      if (isUniform) {
        frameDelay = firstDelay || DEFAULT_GIF_FRAME_DELAY_MS;
      } else {
        const average =
          delays.reduce((acc, value) => acc + value, 0) / delays.length;
        frameDelay = Math.max(Math.round(average), DEFAULT_GIF_FRAME_DELAY_MS);
        warnings.push("프레임 간 딜레이가 일정하지 않아 평균값으로 재생 속도를 적용했습니다.");
      }
    } else {
      frameDelay = DEFAULT_GIF_FRAME_DELAY_MS;
      warnings.push("원본 GIF의 프레임 딜레이 정보를 확인할 수 없어 기본값(100ms)을 사용했습니다.");
    }

    return {
      frames,
      frameDelay,
      format: "gif",
      warnings,
    };
  } catch (error) {
    console.error("GIF conversion error", error);
    return {
      frames: [
        {
          ascii: PLACEHOLDER_FRAME,
          width: PLACEHOLDER_FRAME[0].length,
          height: PLACEHOLDER_FRAME.length,
          toneMode: "mono",
          palette: DEFAULT_COLOR_PALETTE,
        },
      ],
      frameDelay: DEFAULT_GIF_FRAME_DELAY_MS,
      format: "gif",
      warnings: ["GIF 변환 중 오류가 발생해 플레이스홀더를 반환했습니다."],
    };
  }
}
