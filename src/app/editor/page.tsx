"use client";

import Link from "next/link";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  CHARACTER_PRESETS,
  COLOR_PRESETS,
  DEFAULT_COLOR_PALETTE,
  type ConversionResult,
  type QualityLevel,
  type ResolvedPalette,
  type ToneMode,
} from "@/lib/ascii/presets";

const QUALITY_OPTIONS: { value: QualityLevel; label: string; hint: string }[] = [
  { value: "low", label: "LOW", hint: "최소 해상도, 가장 빠른 처리" },
  { value: "mid", label: "MID", hint: "균형 잡힌 해상도" },
  { value: "high", label: "HIGH", hint: "현재 최대 해상도, 처리 시간 증가" },
];

const TONE_OPTIONS: { value: ToneMode; label: string; hint: string }[] = [
  { value: "mono", label: "흑백", hint: "선택한 팔레트의 단색으로 렌더링" },
  { value: "inverted", label: "반전", hint: "밝기 맵핑을 반전시켜 다른 표현" },
  { value: "color", label: "컬러", hint: "원본 픽셀 색상을 유지" },
];

const ASCII_LINE_HEIGHT_RATIO = 1;
const BASE_PREVIEW_MIN_HEIGHT = 160;

const PRESET_OPTIONS = CHARACTER_PRESETS;

interface ApiResponse {
  success: boolean;
  result?: ConversionResult;
  error?: string;
}

export default function EditorPage() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState("");
  const [quality, setQuality] = useState<QualityLevel>("mid");
  const [preset, setPreset] = useState("default");
  const [customChars, setCustomChars] = useState("@%#*+=-:. ");
  const [toneMode, setToneMode] = useState<ToneMode>("mono");
  const [colorPreset, setColorPreset] = useState<string>("none");
  const [brightness, setBrightness] = useState(0);
  const [gamma, setGamma] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ConversionResult | null>(null);
  const asciiContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewMetrics, setPreviewMetrics] = useState({
    width: 0,
    height: 0,
  });

  const currentFrame = useMemo(
    () => (result?.frames?.length ? result.frames[0] : null),
    [result],
  );

  const asciiText = useMemo(() => {
    if (!currentFrame?.ascii?.length) return "";
    return currentFrame.ascii.join("\n");
  }, [currentFrame]);

  const asciiWidth = useMemo(() => {
    if (!currentFrame) return 0;
    return currentFrame.width || currentFrame.ascii[0]?.length || 0;
  }, [currentFrame]);

  const asciiHeight = useMemo(() => {
    if (!currentFrame) return 0;
    return currentFrame.height || currentFrame.ascii.length || 0;
  }, [currentFrame]);

  const colorizedAscii = useMemo(
    () => currentFrame?.colorized ?? null,
    [currentFrame],
  );

  const resolvedPalette = useMemo<ResolvedPalette>(() => {
    if (currentFrame?.palette) {
      return currentFrame.palette;
    }
    const fallback =
      COLOR_PRESETS.find((item) => item.id === colorPreset) ?? null;
    if (fallback) {
      if (fallback.id === "none") {
        return DEFAULT_COLOR_PALETTE;
      }
      return {
        id: fallback.id,
        foreground: fallback.foreground,
        invertedForeground: fallback.invertedForeground,
        background: fallback.background,
      };
    }
    return DEFAULT_COLOR_PALETTE;
  }, [currentFrame, colorPreset]);

  const previewTone = currentFrame?.toneMode ?? toneMode;
  const colorPaletteDisabled = toneMode === "color";

  useEffect(() => {
    if (toneMode === "color" && colorPreset !== "none") {
      setColorPreset("none");
    }
  }, [toneMode, colorPreset]);

  const previewColors = useMemo(
    () => {
      const textColor =
        previewTone === "inverted"
          ? resolvedPalette.invertedForeground
          : resolvedPalette.foreground;
      return {
        text: textColor,
        background: resolvedPalette.background,
        border: textColor,
      };
    },
    [previewTone, resolvedPalette],
  );

  useEffect(() => {
    const node = asciiContainerRef.current;
    if (!node || typeof window === "undefined") return;

    const updateMetrics = () => {
      const width = Math.round(node.clientWidth);
      const rect = node.getBoundingClientRect();
      const availableHeight = Math.max(
        Math.round(window.innerHeight - rect.top - 40),
        120,
      );

      setPreviewMetrics((previous) => {
        if (
          previous.width === width &&
          previous.height === availableHeight
        ) {
          return previous;
        }
        return { width, height: availableHeight };
      });
    };

    updateMetrics();

    let observer: ResizeObserver | null = null;
    if ("ResizeObserver" in window) {
      observer = new ResizeObserver(() => updateMetrics());
      observer.observe(node);
    } else {
      window.addEventListener("resize", updateMetrics);
    }

    return () => {
      if (observer) {
        observer.disconnect();
      } else {
        window.removeEventListener("resize", updateMetrics);
      }
    };
  }, [asciiText]);

  const asciiFontSize = useMemo(() => {
    if (!asciiWidth || !previewMetrics.width) return undefined;

    const horizontalSpace = Math.max(previewMetrics.width - 36, 40);
    const widthBased = horizontalSpace / asciiWidth;

    let heightBased = widthBased;
    if (asciiHeight && previewMetrics.height) {
      const verticalSpace = Math.max(previewMetrics.height - 36, 80);
      heightBased = verticalSpace / (asciiHeight * ASCII_LINE_HEIGHT_RATIO);
    }

    const baseSize = Math.min(widthBased, heightBased);
    const clamped = Math.max(2, Math.min(18, baseSize));
    return clamped;
  }, [asciiWidth, asciiHeight, previewMetrics]);

  const roundedFontSize = useMemo(() => {
    if (!asciiFontSize) return undefined;
    return Math.round(asciiFontSize * 100) / 100;
  }, [asciiFontSize]);

  const asciiContentHeight = useMemo(() => {
    if (!roundedFontSize || !asciiHeight) return undefined;
    return roundedFontSize * asciiHeight * ASCII_LINE_HEIGHT_RATIO;
  }, [roundedFontSize, asciiHeight]);

  const asciiLineHeight = useMemo(() => {
    if (!roundedFontSize) return undefined;
    return roundedFontSize * ASCII_LINE_HEIGHT_RATIO;
  }, [roundedFontSize]);

  const innerMinHeight = useMemo(() => {
    if (!asciiContentHeight) {
      return BASE_PREVIEW_MIN_HEIGHT - 24;
    }
    return Math.max(BASE_PREVIEW_MIN_HEIGHT - 24, asciiContentHeight);
  }, [asciiContentHeight]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (selected.size > 5 * 1024 * 1024) {
      setError("파일 용량은 5MB 이하만 지원합니다.");
      setFile(null);
      return;
    }
    setError(null);
    setFile(selected);
    setResult(null);
  };

  const handleConvert = async () => {
    setError(null);

    if (!file && !sourceUrl.trim()) {
      setError("파일을 업로드하거나 링크를 입력해 주세요.");
      return;
    }

    const formData = new FormData();
    if (file) {
      formData.append("file", file);
    } else if (sourceUrl.trim()) {
      formData.append("url", sourceUrl.trim());
    }

    formData.append(
      "options",
      JSON.stringify({
        paletteId: preset,
        customCharacters: customChars,
        quality,
        toneMode,
        colorPaletteId: colorPreset,
        brightnessOffset: brightness,
        gamma,
      }),
    );

    setIsProcessing(true);

    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json()) as ApiResponse;
      if (!response.ok || !data.success || !data.result) {
        throw new Error(data.error ?? "변환에 실패했습니다.");
      }
      setResult(data.result);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopyAscii = async () => {
    if (!asciiText) return;
    try {
      await navigator.clipboard.writeText(asciiText);
    } catch (err) {
      console.error("Copy failed", err);
      setError("클립보드 복사에 실패했습니다.");
    }
  };

  const currentWarnings = result?.warnings ?? [];
  const isGifResult = result?.format === "gif";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3bff99]/40 pb-4">
        <div>
          <h1 className="text-3xl text-[#f3fff6]">ASCII Editor</h1>
          <p className="text-sm text-[#abf4c9]/80">
            이미지 또는 GIF를 업로드하고 원하는 프리셋과 옵션으로 변환해 보세요.
          </p>
        </div>
        <Link
          href="/"
          className="rounded border border-[#3bff99]/50 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
        >
          ← 홈으로
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="space-y-6">
          <div className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6">
            <h2 className="text-xl text-[#f3fff6]">1. 소스 선택</h2>
            <p className="mt-2 text-xs text-[#abf4c9]/70">
              5MB 이하 PNG, JPG, WebP, GIF 파일을 지원합니다.
            </p>
            <div className="mt-4 grid gap-4">
              <label
                htmlFor="file-upload"
                className="flex cursor-pointer flex-col items-center justify-center rounded border border-dashed border-[#3bff99]/40 bg-black/20 px-6 py-10 text-center text-sm text-[#abf4c9]/80 transition hover:border-[#3bff99]"
              >
                <span className="text-lg text-[#3bff99]">파일 업로드</span>
                <span className="mt-2 text-xs text-[#abf4c9]/70">
                  클릭하거나 파일을 드래그해 주세요
                </span>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleFileChange}
                />
              </label>
              {file && (
                <div className="rounded border border-[#3bff99]/30 bg-black/30 px-3 py-2 text-xs text-[#abf4c9]/80">
                  <div className="flex items-center justify-between">
                    <span>{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setFile(null)}
                      className="text-[#3bff99]/90 hover:text-[#3bff99]"
                    >
                      제거
                    </button>
                  </div>
                  <div className="mt-1 text-[10px] text-[#abf4c9]/50">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/70">
                  링크 입력
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                  placeholder="https://example.com/sample.gif"
                  className="rounded border border-[#3bff99]/30 bg-black/40 px-3 py-2 text-sm text-[#f3fff6] outline-none focus:border-[#3bff99] focus:ring-0"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6">
            <h2 className="text-xl text-[#f3fff6]">2. 프리셋 & 품질</h2>
            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/70">
                  문자 프리셋
                </label>
                <div className="mt-2 grid gap-2">
                  {PRESET_OPTIONS.map((presetOption) => {
                    const isActive = preset === presetOption.id;
                    return (
                      <button
                        key={presetOption.id}
                        type="button"
                        onClick={() => setPreset(presetOption.id)}
                        className={`flex items-center justify-between rounded border px-3 py-2 text-sm transition ${
                          isActive
                            ? "border-[#3bff99] text-[#3bff99]"
                            : "border-[#3bff99]/30 text-[#abf4c9]/80 hover:border-[#3bff99] hover:text-[#3bff99]"
                        }`}
                      >
                        <div className="flex flex-col text-left">
                          <span className="font-semibold">{presetOption.label}</span>
                          <code className="mt-1 text-[10px] tracking-[0.2em] text-[#abf4c9]/60">
                            {presetOption.characters}
                          </code>
                        </div>
                        <span className="text-[10px] uppercase text-[#3bff99]/70">
                          {isActive ? "Selected" : "Select"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/70">
                  품질 설정
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUALITY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setQuality(option.value)}
                      className={`rounded border px-3 py-2 text-xs uppercase tracking-[0.3em] transition ${
                        quality === option.value
                          ? "border-[#3bff99] text-[#3bff99]"
                          : "border-[#3bff99]/30 text-[#abf4c9]/70 hover:border-[#3bff99] hover:text-[#3bff99]"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#abf4c9]/60">
                  {QUALITY_OPTIONS.find((item) => item.value === quality)?.hint}
                </p>
              </div>

              <div className="border-t border-[#3bff99]/20 pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/70">
                    색상 모드
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((option) => {
                      const isActive = toneMode === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setToneMode(option.value)}
                          className={`rounded border px-3 py-2 text-xs transition ${
                            isActive
                              ? "border-[#3bff99] text-[#3bff99]"
                              : "border-[#3bff99]/30 text-[#abf4c9]/70 hover:border-[#3bff99] hover:text-[#3bff99]"
                          }`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-[#abf4c9]/60">
                  {
                    TONE_OPTIONS.find((item) => item.value === toneMode)?.hint ??
                    "선호하는 색상 모드를 선택하세요."
                  }
                </p>

                <div className="mt-4 space-y-2">
                  <span className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/70">
                    색상 프리셋 (흑백/반전 전용)
                  </span>
                  <p className="text-[10px] text-[#abf4c9]/60">
                    컬러 모드에서는 원본 픽셀 색상이 그대로 사용되어 색상 프리셋이 적용되지 않습니다.
                  </p>
                  <div className="grid gap-2">
                    {COLOR_PRESETS.map((palette) => {
                      const isActive = colorPreset === palette.id;
                      return (
                        <button
                          key={palette.id}
                          type="button"
                          onClick={() => {
                            if (!colorPaletteDisabled) {
                              setColorPreset(palette.id);
                            }
                          }}
                          disabled={colorPaletteDisabled}
                          className={`flex items-center justify-between rounded border px-3 py-2 text-left text-sm transition ${
                            isActive
                              ? "border-[#3bff99] text-[#3bff99]"
                              : "border-[#3bff99]/30 text-[#abf4c9]/80 hover:border-[#3bff99] hover:text-[#3bff99]"
                          } ${colorPaletteDisabled ? "cursor-not-allowed opacity-50" : ""}`}
                        >
                          <div>
                            <div className="font-semibold">{palette.label}</div>
                            <div className="text-[10px] text-[#abf4c9]/60">
                              {palette.description}
                            </div>
                          </div>
                          <span
                            aria-hidden
                            className="ml-3 h-5 w-5 rounded-full border border-white/20"
                            style={{ backgroundColor: palette.foreground }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-6">
          <div className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl text-[#f3fff6]">3. 변환 및 결과</h2>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleConvert}
                className="rounded border border-[#3bff99] bg-[#3bff99]/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#3bff99] transition hover:bg-[#3bff99]/20 disabled:cursor-not-allowed disabled:border-[#3bff99]/30 disabled:text-[#3bff99]/40"
              >
                {isProcessing ? "변환 중..." : "변환 실행"}
              </button>
            </div>

            <div
              ref={asciiContainerRef}
              className="mt-4 rounded border p-3 text-sm transition-colors"
              style={{
                minHeight: BASE_PREVIEW_MIN_HEIGHT,
                color: previewColors.text,
                backgroundColor: previewColors.background,
                borderColor: previewColors.border,
              }}
            >
              {isProcessing && <p>서버에서 ASCII 변환을 수행 중입니다...</p>}
              {!isProcessing && asciiText && (
                <div
                  className="rounded border bg-black/40 p-3 transition-colors"
                  style={{
                    minHeight: innerMinHeight,
                    borderColor: previewColors.border,
                  }}
                >
                  <pre
                    className="whitespace-pre"
                    style={{
                      ...(roundedFontSize
                        ? {
                            fontSize: `${roundedFontSize}px`,
                            lineHeight: asciiLineHeight
                              ? `${asciiLineHeight}px`
                              : undefined,
                          }
                        : {}),
                      color: colorizedAscii ? undefined : previewColors.text,
                    }}
                  >
                    {colorizedAscii
                      ? colorizedAscii.map((row, rowIndex) => (
                          <Fragment key={rowIndex}>
                            {row.map((cell, cellIndex) => (
                              <span
                                key={`${rowIndex}-${cellIndex}`}
                                style={{ color: cell.color }}
                              >
                                {cell.char}
                              </span>
                            ))}
                            {"\n"}
                          </Fragment>
                        ))
                      : asciiText}
                  </pre>
                </div>
              )}
              {!isProcessing && !asciiText && (
                <p>변환 전입니다. 파일을 업로드하고 옵션을 선택한 뒤 실행하세요.</p>
              )}
              {asciiText && asciiFontSize && asciiFontSize < 6 && (
                <p className="mt-2 text-[10px] text-[#abf4c9]/60">
                  결과 폭이 넓어 자동으로 축소되었습니다. 더 큰 문자 크기를 원한다면 품질을 낮추거나 문자 팔레트를 조정해 보세요.
                </p>
              )}
            </div>

            {error && (
              <div className="mt-4 rounded border border-red-400/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            {!!currentWarnings.length && (
              <div className="mt-4 space-y-2 text-[11px] text-[#e2ffb9]/80">
                {currentWarnings.map((warning) => (
                  <div
                    key={warning}
                    className="rounded border border-[#e2ffb9]/30 bg-black/40 px-3 py-2"
                  >
                    {warning}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 grid gap-3 text-xs text-[#abf4c9]/70">
              <div className="flex items-center justify-between rounded border border-[#3bff99]/20 bg-black/30 px-3 py-2">
                <span>ASCII 텍스트</span>
                <button
                  type="button"
                  onClick={handleCopyAscii}
                  disabled={!asciiText}
                  className="rounded border border-[#3bff99]/40 px-2 py-1 text-[10px] uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99] disabled:border-[#3bff99]/20 disabled:text-[#3bff99]/30"
                >
                  복사
                </button>
              </div>
              <div className="flex items-center justify-between rounded border border-[#3bff99]/20 bg-black/30 px-3 py-2">
                <span>PNG 다운로드</span>
                <span className="text-[10px] uppercase text-[#abf4c9]/50">
                  변환 로직 완성 후 제공
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[#3bff99]/20 bg-black/30 px-3 py-2">
                <span>GIF 다운로드</span>
                <span className="text-[10px] uppercase text-[#abf4c9]/50">
                  {isGifResult ? "스파이크 구현 후 제공" : "GIF 업로드 시 활성화"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6">
            <h2 className="text-xl text-[#f3fff6]">4. 세부 설정</h2>
            <div className="mt-4 grid gap-4 text-xs text-[#abf4c9]/70">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] uppercase tracking-[0.3em]">
                  문자 팔레트
                </label>
                <textarea
                  rows={3}
                  value={customChars}
                  onChange={(event) => setCustomChars(event.target.value)}
                  className="rounded border border-[#3bff99]/30 bg-black/40 px-3 py-2 text-sm text-[#f3fff6] outline-none focus:border-[#3bff99] focus:ring-0"
                />
                <span className="text-[10px] text-[#abf4c9]/50">
                  프리셋은 세션 동안만 유지됩니다.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] uppercase tracking-[0.3em]">
                    밝기
                  </label>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={brightness}
                    onChange={(event) => setBrightness(Number(event.target.value))}
                    className="accent-[#3bff99]"
                  />
                  <span className="text-[10px] text-[#abf4c9]/50">
                    현재 값: {brightness}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[10px] uppercase tracking-[0.3em]">
                    감마
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={gamma}
                    onChange={(event) => setGamma(Number(event.target.value))}
                    className="accent-[#3bff99]"
                  />
                  <span className="text-[10px] text-[#abf4c9]/50">
                    현재 값: {gamma.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
