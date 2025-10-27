import type { ConversionResultFrame, ColorCell } from "@/lib/ascii/presets";

export interface RenderOptions {
  fontSize?: number;
  fontFamily?: string;
  backgroundColor?: string;
  textColor?: string;
  lineHeight?: number;
}

export interface CanvasRenderResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/**
 * ASCII 텍스트를 Canvas에 렌더링합니다.
 * @param frame 변환된 ASCII 프레임 데이터
 * @param options 렌더링 옵션
 * @returns Canvas 요소와 크기 정보
 */
export function renderAsciiToCanvas(
  frame: ConversionResultFrame,
  options: RenderOptions = {}
): CanvasRenderResult {
  const {
    fontSize = 12,
    fontFamily = '"Courier New", "Courier", monospace',
    backgroundColor = "#000000",
    textColor = "#ffffff",
    lineHeight = fontSize,
  } = options;

  const { ascii, colorized, width: asciiWidth, height: asciiHeight } = frame;

  // 임시 Canvas로 문자 너비 측정
  const tempCanvas = document.createElement("canvas");
  const tempCtx = tempCanvas.getContext("2d");
  if (!tempCtx) {
    throw new Error("Canvas context를 가져올 수 없습니다.");
  }
  tempCtx.font = `${fontSize}px ${fontFamily}`;
  const charWidth = tempCtx.measureText("M").width;

  // 모노스페이스 문자의 종횡비 보정 (서버와 동일한 값 사용)
  const CHARACTER_PIXEL_ASPECT_RATIO = 0.55;
  const adjustedLineHeight = lineHeight * CHARACTER_PIXEL_ASPECT_RATIO;

  // Canvas 크기 계산 (실제 문자 너비 기반, 비율 보정 적용)
  const canvasWidth = Math.ceil(asciiWidth * charWidth);
  const canvasHeight = Math.ceil(asciiHeight * adjustedLineHeight);

  // Canvas 생성
  const canvas = document.createElement("canvas");
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas context를 가져올 수 없습니다.");
  }

  // 배경색 설정
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // 폰트 설정
  ctx.font = `${fontSize}px ${fontFamily}`;
  ctx.textBaseline = "top";

  // ASCII 텍스트 렌더링
  if (colorized && colorized.length > 0) {
    // 컬러 모드: 각 셀의 색상을 개별적으로 렌더링
    renderColorizedAscii(ctx, colorized, charWidth, adjustedLineHeight);
  } else {
    // 단색 모드: 전체 텍스트를 한 번에 렌더링
    ctx.fillStyle = textColor;
    for (let y = 0; y < asciiHeight; y++) {
      const line = ascii[y];
      if (line) {
        ctx.fillText(line, 0, y * adjustedLineHeight);
      }
    }
  }

  return {
    canvas,
    width: canvasWidth,
    height: canvasHeight,
  };
}

/**
 * 컬러 ASCII 데이터를 Canvas에 렌더링합니다.
 */
function renderColorizedAscii(
  ctx: CanvasRenderingContext2D,
  colorized: ColorCell[][],
  charWidth: number,
  lineHeight: number
): void {
  for (let y = 0; y < colorized.length; y++) {
    const row = colorized[y];
    if (!row) continue;

    for (let x = 0; x < row.length; x++) {
      const cell = row[x];
      if (!cell) continue;

      ctx.fillStyle = cell.color;
      ctx.fillText(cell.char, x * charWidth, y * lineHeight);
    }
  }
}

/**
 * Canvas를 Blob으로 변환합니다.
 * @param canvas Canvas 요소
 * @param mimeType MIME 타입 (기본값: "image/png")
 * @param quality 품질 (0-1, JPEG에만 적용)
 * @returns Promise<Blob>
 */
export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string = "image/png",
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Canvas를 Blob으로 변환할 수 없습니다."));
        }
      },
      mimeType,
      quality
    );
  });
}

/**
 * 여러 프레임을 하나의 Canvas에 순차적으로 렌더링합니다.
 * GIF 생성 시 사용됩니다.
 */
export function renderFramesToCanvas(
  frames: ConversionResultFrame[],
  options: RenderOptions = {}
): HTMLCanvasElement[] {
  return frames.map((frame) => renderAsciiToCanvas(frame, options).canvas);
}
