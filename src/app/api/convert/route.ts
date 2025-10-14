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
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`이미지를 불러오는데 실패했습니다. (${response.status})`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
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
