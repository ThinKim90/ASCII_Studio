"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHARACTER_PRESETS,
  COLOR_PRESETS,
  DEFAULT_COLOR_PALETTE,
  type ConversionResult,
  type QualityLevel,
  type ResolvedPalette,
  type ToneMode,
} from "@/lib/ascii/presets";
import { renderAsciiToCanvas, canvasToBlob } from "@/lib/canvas/render";
import GIF from "gif.js";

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

const ASCII_LINE_HEIGHT_RATIO = 0.55;
const BASE_PREVIEW_MIN_HEIGHT = 160;

const PRESET_OPTIONS = CHARACTER_PRESETS;

interface ApiResponse {
  success: boolean;
  result?: ConversionResult;
  error?: string;
}

type ActiveSourceType = "none" | "file" | "url";

type DownloadVariant = "ascii-text" | "json" | "png" | "gif";

interface DownloadOption {
  id: DownloadVariant;
  label: string;
}

interface FloatingToolbarProps {
  isProcessing: boolean;
  canConvert: boolean;
  sourceLabel: string;
  onTriggerFilePicker: () => void;
  onOpenSettings: () => void;
  onConvert: () => void;
  activeSourceType: ActiveSourceType;
  onClearFile: () => void;
  onClearUrl: () => void;
  downloadOptions: DownloadOption[];
  onDownload: (variant: DownloadVariant) => void;
}

function FloatingToolbar({
  isProcessing,
  canConvert,
  sourceLabel,
  onTriggerFilePicker,
  onOpenSettings,
  onConvert,
  activeSourceType,
  onClearFile,
  onClearUrl,
  downloadOptions,
  onDownload,
}: FloatingToolbarProps) {
  const showClearButton = activeSourceType !== "none";
  const hasDownloadOptions = downloadOptions.length > 0;
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isDownloadOpen) {
      return;
    }
    const handleOutsideClick = (event: MouseEvent) => {
      if (!dropdownRef.current?.contains(event.target as Node)) {
        setIsDownloadOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [isDownloadOpen]);

  useEffect(() => {
    if (isProcessing || !hasDownloadOptions) {
      setIsDownloadOpen(false);
    }
  }, [isProcessing, hasDownloadOptions]);

  const handleDownloadClick = (variant: DownloadVariant) => {
    onDownload(variant);
    setIsDownloadOpen(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-6 z-30 flex justify-center px-4 sm:top-8">
      <div className="pointer-events-auto flex w-full max-w-3xl flex-wrap items-center gap-3 rounded-full border border-[#3bff99]/40 bg-black/80 px-4 py-3 text-xs text-[#f3fff6] shadow-xl backdrop-blur sm:flex-nowrap">
        <button
          type="button"
          onClick={onTriggerFilePicker}
          className="rounded-full border border-[#3bff99]/40 px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
        >
          파일 선택
        </button>
        <div className="flex min-w-0 flex-1 items-center gap-2 text-[11px] text-[#abf4c9]/80">
          <span className="truncate">{sourceLabel}</span>
          {showClearButton && (
            <button
              type="button"
              onClick={activeSourceType === "file" ? onClearFile : onClearUrl}
              className="shrink-0 rounded-full border border-[#3bff99]/40 px-2 py-1 text-[10px] uppercase tracking-[0.3em] text-[#3bff99]/70 transition hover:border-[#3bff99] hover:text-[#3bff99]"
            >
              초기화
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="rounded-full border border-[#3bff99]/40 px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
        >
          세팅
        </button>
        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
          <button
            type="button"
            disabled={!canConvert || isProcessing}
            onClick={onConvert}
            className="rounded-full border border-[#3bff99] bg-[#3bff99]/10 px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-[#3bff99] transition hover:bg-[#3bff99]/20 disabled:cursor-not-allowed disabled:border-[#3bff99]/30 disabled:text-[#3bff99]/40"
          >
            {isProcessing ? "변환 중" : "변환"}
          </button>
          {hasDownloadOptions && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDownloadOpen((previous) => !previous)}
                className="rounded-full border border-[#3bff99]/40 px-4 py-2 text-[11px] uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
                aria-haspopup="menu"
                aria-expanded={isDownloadOpen}
              >
                다운로드
              </button>
              {isDownloadOpen && (
                <div className="absolute right-0 top-full z-20 mt-2 w-48 overflow-hidden rounded-lg border border-[#3bff99]/40 bg-black/90 text-left text-[11px] text-[#f3fff6] shadow-lg backdrop-blur">
                  {downloadOptions.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleDownloadClick(option.id)}
                      className="block w-full border-b border-[#3bff99]/20 px-4 py-2 uppercase tracking-[0.25em] text-[#abf4c9]/80 transition hover:bg-[#3bff99]/10 hover:text-[#3bff99] last:border-b-0"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  sourceUrl: string;
  onSourceUrlChange: (value: string) => void;
  selectedFile: File | null;
  onClearFile: () => void;
  onClearUrl: () => void;
  preset: string;
  onPresetChange: (value: string) => void;
  quality: QualityLevel;
  onQualityChange: (value: QualityLevel) => void;
  toneMode: ToneMode;
  onToneModeChange: (value: ToneMode) => void;
  colorPreset: string;
  onColorPresetChange: (value: string) => void;
  colorPaletteDisabled: boolean;
  customChars: string;
  onCustomCharsChange: (value: string) => void;
  brightness: number;
  onBrightnessChange: (value: number) => void;
  gamma: number;
  onGammaChange: (value: number) => void;
  onConvert: () => void;
  isProcessing: boolean;
}

function SettingsPanel({
  isOpen,
  onClose,
  sourceUrl,
  onSourceUrlChange,
  selectedFile,
  onClearFile,
  onClearUrl,
  preset,
  onPresetChange,
  quality,
  onQualityChange,
  toneMode,
  onToneModeChange,
  colorPreset,
  onColorPresetChange,
  colorPaletteDisabled,
  customChars,
  onCustomCharsChange,
  brightness,
  onBrightnessChange,
  gamma,
  onGammaChange,
  onConvert,
  isProcessing,
}: SettingsPanelProps) {
  if (!isOpen) {
    return null;
  }

  const selectedPreset = PRESET_OPTIONS.find((item) => item.id === preset);
  const activeQuality = QUALITY_OPTIONS.find((item) => item.value === quality);
  const activeTone = TONE_OPTIONS.find((item) => item.value === toneMode);
  const canConvert = Boolean(selectedFile || sourceUrl.trim());

  return (
    <div className="fixed inset-0 z-40 flex">
      <button
        type="button"
        aria-label="설정 닫기"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div className="relative z-10 ml-auto flex h-full w-full max-w-lg flex-col border-l border-[#3bff99]/30 bg-[#040b05]/95 text-[#f3fff6] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#3bff99]/20 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold tracking-[0.2em] text-[#3bff99]">
              세부 설정
            </h2>
            <p className="mt-1 text-xs text-[#abf4c9]/70">
              소스·프리셋·톤·세부 파라미터를 이곳에서 조정하세요.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-[#3bff99]/40 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
          >
            닫기
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="space-y-8">
            <section>
              <h3 className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/80">
                소스 옵션
              </h3>
              <p className="mt-2 text-[11px] text-[#abf4c9]/60">
                5MB 이하 PNG, JPG, WebP, GIF 파일 또는 온라인 이미지를 사용할 수 있습니다.
              </p>
              <div className="mt-4 space-y-3 text-xs text-[#abf4c9]/70">
                {selectedFile ? (
                  <div className="flex items-center justify-between rounded border border-[#3bff99]/30 bg-black/40 px-3 py-2">
                    <div className="min-w-0">
                      <span className="truncate font-semibold text-[#3bff99]">
                        {selectedFile.name}
                      </span>
                      <div className="mt-1 text-[10px] text-[#abf4c9]/50">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onClearFile}
                      className="rounded border border-[#3bff99]/40 px-2 py-1 text-[10px] uppercase tracking-[0.3em] text-[#3bff99]/70 transition hover:border-[#3bff99] hover:text-[#3bff99]"
                    >
                      파일 제거
                    </button>
                  </div>
                ) : (
                  <p className="rounded border border-dashed border-[#3bff99]/30 bg-black/40 px-3 py-3 text-center text-[11px] text-[#abf4c9]/60">
                    플로팅 메뉴에서 파일을 선택하면 이곳에 표시됩니다.
                  </p>
                )}

                <div className="space-y-2">
                  <label className="text-[11px] uppercase tracking-[0.3em] text-[#abf4c9]/60">
                    링크 입력
                  </label>
                  <input
                    type="url"
                    value={sourceUrl}
                    onChange={(event) => onSourceUrlChange(event.target.value)}
                    placeholder="https://example.com/sample.gif"
                    className="w-full rounded border border-[#3bff99]/30 bg-black/40 px-3 py-2 text-sm text-[#f3fff6] outline-none focus:border-[#3bff99] focus:ring-0"
                  />
                  {sourceUrl && (
                    <button
                      type="button"
                      onClick={onClearUrl}
                      className="rounded border border-[#3bff99]/30 px-2 py-1 text-[10px] uppercase tracking-[0.3em] text-[#3bff99]/70 transition hover:border-[#3bff99] hover:text-[#3bff99]"
                    >
                      링크 초기화
                    </button>
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/80">
                    문자 프리셋
                  </h3>
                  {selectedPreset && (
                    <span className="text-[10px] uppercase text-[#3bff99]/70">
                      {selectedPreset.label}
                    </span>
                  )}
                </div>
                <div className="mt-2 grid gap-2">
                  {PRESET_OPTIONS.map((presetOption) => {
                    const isActive = preset === presetOption.id;
                    return (
                      <button
                        key={presetOption.id}
                        type="button"
                        onClick={() => onPresetChange(presetOption.id)}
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
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/80">
                    품질 설정
                  </h3>
                  {activeQuality && (
                    <span className="text-[10px] uppercase text-[#3bff99]/70">
                      {activeQuality.label}
                    </span>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUALITY_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => onQualityChange(option.value)}
                      className={`rounded border px-3 py-2 text-[11px] uppercase tracking-[0.3em] transition ${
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
                  {activeQuality?.hint}
                </p>
              </div>

              <div className="space-y-3 border-t border-[#3bff99]/20 pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-xs uppercase tracking-[0.3em] text-[#abf4c9]/80">
                    색상 모드
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {TONE_OPTIONS.map((option) => {
                      const isActive = toneMode === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => onToneModeChange(option.value)}
                          className={`rounded border px-3 py-2 text-[11px] transition ${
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
                <p className="text-[11px] text-[#abf4c9]/60">{activeTone?.hint}</p>

                <div className="mt-4 space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.3em] text-[#abf4c9]/60">
                    색상 프리셋 (흑백/반전 전용)
                  </span>
                  <p className="text-[10px] text-[#abf4c9]/60">
                    컬러 모드에서는 원본 픽셀 색상이 그대로 사용됩니다.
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
                              onColorPresetChange(palette.id);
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
            </section>

            <section className="space-y-4">
              <div className="flex flex-col gap-2">
                <label className="text-[11px] uppercase tracking-[0.3em] text-[#abf4c9]/80">
                  문자 팔레트
                </label>
                <textarea
                  rows={3}
                  value={customChars}
                  onChange={(event) => onCustomCharsChange(event.target.value)}
                  className="rounded border border-[#3bff99]/30 bg-black/40 px-3 py-2 text-sm text-[#f3fff6] outline-none focus:border-[#3bff99] focus:ring-0"
                />
                <span className="text-[10px] text-[#abf4c9]/50">
                  프리셋 커스텀 문자는 세션 동안 유지됩니다.
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] uppercase tracking-[0.3em] text-[#abf4c9]/80">
                    밝기
                  </label>
                  <input
                    type="range"
                    min={-50}
                    max={50}
                    value={brightness}
                    onChange={(event) => onBrightnessChange(Number(event.target.value))}
                    className="accent-[#3bff99]"
                  />
                  <span className="text-[10px] text-[#abf4c9]/50">현재 값: {brightness}</span>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] uppercase tracking-[0.3em] text-[#abf4c9]/80">
                    감마
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={gamma}
                    onChange={(event) => onGammaChange(Number(event.target.value))}
                    className="accent-[#3bff99]"
                  />
                  <span className="text-[10px] text-[#abf4c9]/50">현재 값: {gamma.toFixed(1)}</span>
                </div>
              </div>
            </section>
          </div>
        </div>

        <div className="border-t border-[#3bff99]/20 bg-black/60 px-6 py-4">
          <button
            type="button"
            onClick={onConvert}
            disabled={isProcessing || !canConvert}
            className="w-full rounded border border-[#3bff99] bg-[#3bff99]/10 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#3bff99] transition hover:bg-[#3bff99]/20 disabled:cursor-not-allowed disabled:border-[#3bff99]/30 disabled:text-[#3bff99]/40"
          >
            {isProcessing ? "변환 중..." : "현재 설정으로 변환"}
          </button>
        </div>
      </div>
    </div>
  );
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
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [previewMetrics, setPreviewMetrics] = useState({
    width: 0,
    height: 0,
  });
  const [activeFrameIndex, setActiveFrameIndex] = useState(0);
  const currentFrame = useMemo(
    () => {
      if (!result?.frames?.length) return null;
      const safeIndex = activeFrameIndex % result.frames.length;
      return result.frames[safeIndex] ?? result.frames[0];
    },
    [result, activeFrameIndex],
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

  const previewAspectRatio = useMemo(() => {
    if (asciiWidth && asciiHeight) {
      return asciiWidth / asciiHeight;
    }
    return 1;
  }, [asciiWidth, asciiHeight]);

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
    if (typeof window === "undefined") {
      return;
    }
    const updateViewport = () => {
      setViewportHeight(window.innerHeight);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  useEffect(() => {
    if (toneMode === "color" && colorPreset !== "none") {
      setColorPreset("none");
    }
  }, [toneMode, colorPreset]);

  useEffect(() => {
    setActiveFrameIndex(0);
  }, [result?.frames]);

  useEffect(() => {
    if (!result?.frames?.length || result.format !== "gif") {
      return undefined;
    }

    const delay = Math.max(result.frameDelay ?? 100, 30);
    const timer = window.setInterval(() => {
      setActiveFrameIndex((previous) => (previous + 1) % result.frames.length);
    }, delay);

    return () => window.clearInterval(timer);
  }, [result]);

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
    if (!viewportHeight) {
      return;
    }
    const height = Math.max(
      Math.round(viewportHeight),
      BASE_PREVIEW_MIN_HEIGHT,
    );
    const width = Math.max(
      Math.round(height * previewAspectRatio),
      BASE_PREVIEW_MIN_HEIGHT,
    );

    setPreviewMetrics((previous) => {
      if (previous.width === width && previous.height === height) {
        return previous;
      }
      return { width, height };
    });
  }, [viewportHeight, previewAspectRatio]);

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

  const asciiLineHeight = useMemo(() => {
    if (!roundedFontSize) return undefined;
    return roundedFontSize * ASCII_LINE_HEIGHT_RATIO;
  }, [roundedFontSize]);

  const previewHeight = useMemo(() => {
    if (previewMetrics.height) return previewMetrics.height;
    if (viewportHeight) {
      return Math.max(viewportHeight, BASE_PREVIEW_MIN_HEIGHT);
    }
    return BASE_PREVIEW_MIN_HEIGHT;
  }, [previewMetrics.height, viewportHeight]);

  const previewWidth = useMemo(() => {
    if (previewMetrics.width) return previewMetrics.width;
    const baseHeight = viewportHeight
      ? Math.max(viewportHeight, BASE_PREVIEW_MIN_HEIGHT)
      : BASE_PREVIEW_MIN_HEIGHT;
    return Math.max(
      Math.round(baseHeight * previewAspectRatio),
      BASE_PREVIEW_MIN_HEIGHT,
    );
  }, [previewMetrics.width, viewportHeight, previewAspectRatio]);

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
    event.target.value = "";
  };

  const handleClearFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleClearUrl = () => {
    setSourceUrl("");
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
  const activeSourceType: ActiveSourceType = file
    ? "file"
    : sourceUrl.trim()
      ? "url"
      : "none";
  const canConvert = activeSourceType !== "none";
  const readableSourceLabel = useMemo(() => {
    if (file) {
      const sizeMb = (file.size / 1024 / 1024).toFixed(2);
      return `${file.name} • ${sizeMb}MB`;
    }
    const trimmedUrl = sourceUrl.trim();
    if (trimmedUrl) {
      const maxLength = 48;
      return trimmedUrl.length > maxLength
        ? `${trimmedUrl.slice(0, maxLength - 1)}…`
        : trimmedUrl;
    }
    return "파일 또는 링크를 선택해주세요";
  }, [file, sourceUrl]);
  const selectedPreset = useMemo(
    () => PRESET_OPTIONS.find((item) => item.id === preset),
    [preset],
  );
  const selectedQuality = useMemo(
    () => QUALITY_OPTIONS.find((item) => item.value === quality),
    [quality],
  );
  const selectedTone = useMemo(
    () => TONE_OPTIONS.find((item) => item.value === toneMode),
    [toneMode],
  );

  const downloadOptions = useMemo<DownloadOption[]>(
    () => {
      if (!result) return [];
      const textLabel = isGifResult
        ? "프레임 텍스트 (.txt)"
        : "ASCII 텍스트 (.txt)";
      const options: DownloadOption[] = [
        { id: "png", label: "PNG 이미지 (.png)" },
        { id: "ascii-text", label: textLabel },
        { id: "json", label: "결과 JSON (.json)" },
      ];
      if (isGifResult) {
        options.unshift({ id: "gif", label: "ASCII GIF (.gif)" });
      }
      return options;
    },
    [result, isGifResult],
  );

  const triggerFileDownload = useCallback((blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }, []);

  const handleDownload = useCallback(
    (variant: DownloadVariant) => {
      if (!result) return;
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const baseName = result.format === "gif" ? "ascii-gif" : "ascii-image";

      if (variant === "ascii-text") {
        const content = result.frames
          .map((frame, index) => {
            if (result.frames.length > 1) {
              return [`# Frame ${index + 1}`, frame.ascii.join("\n")].join(
                "\n",
              );
            }
            return frame.ascii.join("\n");
          })
          .join(result.frames.length > 1 ? "\n\n" : "\n");
        const suffix = result.frames.length > 1 ? "-frames" : "";
        const blob = new Blob([content], {
          type: "text/plain;charset=utf-8",
        });
        triggerFileDownload(
          blob,
          `${baseName}-${timestamp}${suffix}.txt`,
        );
        return;
      }

      if (variant === "json") {
        const blob = new Blob([JSON.stringify(result, null, 2)], {
          type: "application/json;charset=utf-8",
        });
        triggerFileDownload(blob, `${baseName}-${timestamp}.json`);
        return;
      }

      if (variant === "png") {
        // 현재 프레임을 PNG로 다운로드
        const currentFrame = result.frames[activeFrameIndex] || result.frames[0];
        if (!currentFrame) return;

        const renderOptions = {
          fontSize: roundedFontSize || 12,
          backgroundColor: resolvedPalette.background,
          textColor: previewTone === "inverted" 
            ? resolvedPalette.invertedForeground 
            : resolvedPalette.foreground,
          lineHeight: asciiLineHeight || (roundedFontSize || 12) * ASCII_LINE_HEIGHT_RATIO,
        };

        const { canvas } = renderAsciiToCanvas(currentFrame, renderOptions);
        
        canvasToBlob(canvas, "image/png").then((blob) => {
          triggerFileDownload(blob, `${baseName}-${timestamp}.png`);
        }).catch((error) => {
          console.error("PNG 생성 실패:", error);
          setError("PNG 이미지 생성에 실패했습니다.");
        });
        return;
      }

      if (variant === "gif" && isGifResult) {
        // GIF 애니메이션 생성
        const renderOptions = {
          fontSize: roundedFontSize || 12,
          backgroundColor: resolvedPalette.background,
          textColor: previewTone === "inverted" 
            ? resolvedPalette.invertedForeground 
            : resolvedPalette.foreground,
          lineHeight: asciiLineHeight || (roundedFontSize || 12) * ASCII_LINE_HEIGHT_RATIO,
        };

        // 첫 번째 프레임으로 크기 계산
        const firstFrame = result.frames[0];
        const { width: canvasWidth, height: canvasHeight } = renderAsciiToCanvas(firstFrame, renderOptions);

        const gif = new GIF({
          workers: 2,
          quality: 10,
          width: canvasWidth,
          height: canvasHeight,
          workerScript: "/gif.worker.js",
        });

        // 각 프레임을 Canvas에 렌더링하고 GIF에 추가
        result.frames.forEach((frame) => {
          const { canvas } = renderAsciiToCanvas(frame, renderOptions);
          gif.addFrame(canvas, { delay: result.frameDelay || 100 });
        });

        gif.on("finished", (blob) => {
          triggerFileDownload(blob, `${baseName}-${timestamp}.gif`);
        });

        gif.on("progress", (progress) => {
          console.log(`GIF 생성 진행률: ${Math.round(progress * 100)}%`);
        });

        gif.render();
        return;
      }
    },
    [result, triggerFileDownload, activeFrameIndex, resolvedPalette, previewTone, isGifResult, setError, roundedFontSize, asciiLineHeight],
  );

  return (
    <div className="relative min-h-screen pb-36">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
        className="hidden"
        onChange={handleFileChange}
      />
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 pb-40 pt-32 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3bff99]/40 pb-4">
          <div>
            <h1 className="text-3xl text-[#f3fff6]">ASCII Editor</h1>
            <p className="text-sm text-[#abf4c9]/80">
              플로팅 메뉴에서 소스를 선택하고, 세팅 패널에서 세부 옵션을 조정해 보세요.
            </p>
          </div>
          <Link
            href="/"
            className="rounded border border-[#3bff99]/50 px-4 py-2 text-xs uppercase tracking-[0.3em] text-[#3bff99]/80 transition hover:border-[#3bff99] hover:text-[#3bff99]"
          >
            ← 홈으로
          </Link>
        </div>

        <section className="rounded-lg border border-[#3bff99]/40 bg-black/30 p-6 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl text-[#f3fff6]">미리보기</h2>
              <p className="mt-1 text-xs text-[#abf4c9]/70">
                {isProcessing
                  ? "서버에서 ASCII 변환을 수행 중입니다..."
                  : canConvert
                    ? "설정을 마친 뒤 변환 버튼을 눌러 결과를 확인하세요."
                    : "먼저 파일을 업로드하거나 링크를 입력해 주세요."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#abf4c9]/60">
              <span className="rounded-full border border-[#3bff99]/20 px-3 py-1">
                프리셋: {selectedPreset?.label ?? "커스텀"}
              </span>
              <span className="rounded-full border border-[#3bff99]/20 px-3 py-1">
                품질: {selectedQuality?.label ?? "MID"}
              </span>
              <span className="rounded-full border border-[#3bff99]/20 px-3 py-1">
                톤: {selectedTone?.label ?? "흑백"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-[#abf4c9]/70">
            <span className="rounded-full border border-[#3bff99]/20 px-3 py-1">
              소스: {readableSourceLabel}
            </span>
            {asciiText && (
              <span className="rounded-full border border-[#3bff99]/20 px-3 py-1">
                결과 크기: {asciiWidth}×{asciiHeight}
              </span>
            )}
          </div>

          <div className="mt-6 flex justify-center overflow-x-auto">
            <div
              className="flex flex-col rounded border text-sm transition-colors"
              style={{
                height: `${previewHeight}px`,
                width: `${previewWidth}px`,
                minHeight: BASE_PREVIEW_MIN_HEIGHT,
                minWidth: BASE_PREVIEW_MIN_HEIGHT,
                color: previewColors.text,
                backgroundColor: previewColors.background,
                borderColor: previewColors.border,
              }}
            >
              {isProcessing && (
                <div className="flex flex-1 items-center justify-center p-3">
                  <p>서버에서 ASCII 변환을 수행 중입니다...</p>
                </div>
              )}
              {!isProcessing && asciiText && (
                <div
                  className="flex-1 overflow-auto rounded border bg-black/40 p-3 transition-colors"
                  style={{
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
                <div className="flex flex-1 items-center justify-center p-3">
                  <p>변환 전입니다. 플로팅 메뉴에서 소스를 준비한 뒤 변환 버튼을 눌러주세요.</p>
                </div>
              )}
            </div>
          </div>

          {asciiText && asciiFontSize && asciiFontSize < 6 && (
            <p className="mt-2 text-[10px] text-[#abf4c9]/60">
              결과 폭이 넓어 자동으로 축소되었습니다. 더 큰 문자 크기를 원한다면 품질을 낮추거나 문자 팔레트를 조정해 보세요.
            </p>
          )}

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
            <div className="rounded border border-[#3bff99]/20 bg-black/30 px-3 py-2">
              <span className="font-medium text-[#f3fff6]">다운로드 안내</span>
              <p className="mt-1 text-[10px] uppercase text-[#abf4c9]/50">
                변환이 완료되면 상단 플로팅 메뉴에서 원하는 유형을 선택해 즉시 내려받을 수 있습니다.
              </p>
            </div>
          </div>
        </section>
      </div>

      <FloatingToolbar
        isProcessing={isProcessing}
        canConvert={canConvert}
        sourceLabel={readableSourceLabel}
        onTriggerFilePicker={() => fileInputRef.current?.click()}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onConvert={handleConvert}
        activeSourceType={activeSourceType}
        onClearFile={handleClearFile}
        onClearUrl={handleClearUrl}
        downloadOptions={downloadOptions}
        onDownload={handleDownload}
      />

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        sourceUrl={sourceUrl}
        onSourceUrlChange={setSourceUrl}
        selectedFile={file}
        onClearFile={handleClearFile}
        onClearUrl={handleClearUrl}
        preset={preset}
        onPresetChange={setPreset}
        quality={quality}
        onQualityChange={setQuality}
        toneMode={toneMode}
        onToneModeChange={setToneMode}
        colorPreset={colorPreset}
        onColorPresetChange={setColorPreset}
        colorPaletteDisabled={colorPaletteDisabled}
        customChars={customChars}
        onCustomCharsChange={setCustomChars}
        brightness={brightness}
        onBrightnessChange={setBrightness}
        gamma={gamma}
        onGammaChange={setGamma}
        onConvert={handleConvert}
        isProcessing={isProcessing}
      />
    </div>
  );
}
