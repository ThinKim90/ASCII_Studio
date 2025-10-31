import { NextResponse } from "next/server";
import { convertBuffer } from "@/lib/ascii/convert";
import type { ConversionOptions } from "@/lib/ascii/presets";

export const runtime = "nodejs";

function parseOptions(rawOptions: FormDataEntryValue | null): ConversionOptions {
  const fallback: ConversionOptions = {
    paletteId: "default",
    customCharacters: undefined,
    colorPaletteId: "none",
    toneMode: "mono",
    quality: "mid",
    brightnessOffset: 0,
    gamma: 1,
  };

  if (typeof rawOptions === "string") {
    try {
      const parsed = JSON.parse(rawOptions) as Partial<ConversionOptions>;
      return {
        paletteId: parsed.paletteId ?? fallback.paletteId,
        customCharacters: parsed.customCharacters ?? fallback.customCharacters,
        colorPaletteId: parsed.colorPaletteId ?? fallback.colorPaletteId,
        toneMode: parsed.toneMode ?? fallback.toneMode,
        quality: parsed.quality ?? fallback.quality,
        brightnessOffset:
          parsed.brightnessOffset ?? fallback.brightnessOffset,
        gamma: parsed.gamma ?? fallback.gamma,
      };
    } catch (error) {
      console.warn("Failed to parse options JSON", error);
    }
  }

  return fallback;
}

async function getBufferFromSource(
  file: File | null,
  url: string | null,
): Promise<Buffer> {
  if (file) {
    const arrayBuffer = await file.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  if (url) {
    // URL 유효성 검증
    let validUrl: URL;
    try {
      validUrl = new URL(url);
      if (!['http:', 'https:'].includes(validUrl.protocol)) {
        throw new Error('HTTP 또는 HTTPS URL만 지원합니다.');
      }
    } catch (e) {
      throw new Error('유효하지 않은 URL입니다.');
    }

    // 타임아웃과 함께 fetch
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10초 타임아웃

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'ASCII-Studio/1.0',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`이미지를 불러오는데 실패했습니다. (${response.status})`);
      }

      // Content-Type 검증
      const contentType = response.headers.get('content-type');
      if (contentType && !contentType.startsWith('image/')) {
        throw new Error('정확한 링크 주소가 아닙니다. 이미지를 새 탭에서 열고 주소창의 URL을 복사해주세요.');
      }

      const arrayBuffer = await response.arrayBuffer();
      
      if (arrayBuffer.byteLength === 0) {
        throw new Error('빈 파일입니다.');
      }

      return Buffer.from(arrayBuffer);
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('요청 시간이 초과되었습니다. (10초)');
        }
        throw error;
      }
      throw new Error('이미지를 불러오는 중 오류가 발생했습니다.');
    }
  }

  throw new Error("파일 또는 URL이 필요합니다.");
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const urlEntry = formData.get("url");
    const optionsEntry = formData.get("options");

    const buffer = await getBufferFromSource(
      file instanceof File ? file : null,
      typeof urlEntry === "string" ? urlEntry : null,
    );

    const options = parseOptions(optionsEntry);

    const result = await convertBuffer(buffer, options);
    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Conversion API error", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
}
