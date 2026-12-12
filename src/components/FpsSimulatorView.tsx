import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Cpu,
  HardDrive,
  MemoryStick,
  Monitor,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { getGpuCapabilities, simulateAllGames } from '../engines/fpsSimulator';
import { TRANSLATIONS } from '../i18n/translations';
import {
  FpsSimSettings,
  FrameGenMode,
  PcBuild,
  QualityPreset,
  RayTracingMode,
  ResolutionOption,
  UpscalerQuality,
  UpscalerType,
} from '../types/hardware';
import { AppLanguage } from '../types/settings';

interface FpsSimulatorViewProps {
  language: AppLanguage;
  build: PcBuild;
  settings: FpsSimSettings;
  onChangeSettings: (patch: Partial<FpsSimSettings>) => void;
  onBackToConfigurator: () => void;
}

const RESOLUTIONS: { id: ResolutionOption; label: string; sub: string }[] = [
  { id: '1080p', label: '1080p', sub: 'Full HD' },
  { id: '1440p', label: '1440p', sub: 'Quad HD' },
  { id: '4K', label: '4K', sub: 'Ultra HD' },
];

const PRESET_KEYS: QualityPreset[] = ['low', 'medium', 'high', 'ultra'];
const UPSCALER_QUALITY_KEYS: UpscalerQuality[] = ['quality', 'balanced', 'performance'];

export const FpsSimulatorView: React.FC<FpsSimulatorViewProps> = ({
  language,
  build,
  settings,
  onChangeSettings,
  onBackToConfigurator,
}) => {
  const t = TRANSLATIONS[language];
  const caps = useMemo(() => getGpuCapabilities(build), [build]);
  const results = useMemo(() => simulateAllGames(build, settings), [build, settings]);

  if (!build.cpu || !build.gpu) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-black p-6">
        <div className="max-w-md border border-[#262626] bg-[#0a0a0a] p-8 text-center">
          <p className="text-sm font-medium text-white">{t.fps.needCpuGpuTitle}</p>
          <p className="mt-2 text-xs leading-relaxed text-[#8a8a8a]">{t.fps.needCpuGpuDesc}</p>
          <button
            type="button"
            onClick={onBackToConfigurator}
            className="cosmos-btn-active mt-5 px-5 py-2 text-xs font-medium"
          >
            {t.fps.backToConfig}
          </button>
        </div>
      </div>
    );
  }

  const avgAcrossGames = Math.round(
    results.reduce((acc, r) => acc + r.avgFps, 0) / Math.max(1, results.length)
  );
  const vramIssueCount = results.filter((r) => r.vramOverflowGb > 0).length;
  const cpuBoundCount = results.filter((r) => r.bottleneck === 'CPU').length;

  const rtOptions: { id: RayTracingMode; label: string; disabled: boolean }[] = [
    { id: 'off', label: t.fps.off, disabled: false },
    { id: 'rt', label: 'Ray Tracing', disabled: !caps.canUseRT },
    { id: 'pt', label: 'Path Tracing', disabled: !caps.canUseRT },
  ];

  const upscalerOptions: { id: UpscalerType; label: string; disabled: boolean }[] = [
    { id: 'off', label: t.fps.native, disabled: false },
    {
      id: 'dlss',
      label: `DLSS ${build.gpu.dlssVersion ?? ''}`.trim(),
      disabled: !caps.canUseDLSS,
    },
    { id: 'fsr', label: 'FSR 3', disabled: false },
    { id: 'xess', label: 'XeSS', disabled: !caps.canUseXeSS },
  ];

  const fgOptions: { id: FrameGenMode; label: string; disabled: boolean }[] = [
    { id: 'off', label: t.fps.off, disabled: false },
    { id: 'dlss-fg', label: 'DLSS FG (2x)', disabled: !caps.canUseDLSSFG },
    { id: 'dlss-mfg', label: 'DLSS 4 MFG', disabled: !caps.canUseDLSSMFG },
    { id: 'fsr-fg', label: 'FSR FG', disabled: !caps.canUseFSRFG },
  ];

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto bg-black">
      <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 lg:p-6">
        {/* Top Hardware Summary Strip */}
        <div className="grid grid-cols-1 gap-2.5 border border-[#262626] bg-[#080808] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-3">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-white" strokeWidth={1.6} />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.processor}
              </div>
              <div className="truncate text-xs font-medium text-white">{build.cpu.name}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8a8a8a]">
                {build.cpu.cores}C/{build.cpu.threads}T · L3 {build.cpu.l3CacheMb} {t.catalog.mb}
                {build.cpu.isX3D ? ' · 3D V-Cache' : ''}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Monitor className="mt-0.5 h-4 w-4 shrink-0 text-white" strokeWidth={1.6} />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.graphicsCard}
              </div>
              <div className="truncate text-xs font-medium text-white">{build.gpu.name}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8a8a8a]">
                {build.gpu.vramGb} {t.catalog.gb} {build.gpu.vramType} ·{' '}
                {build.gpu.supportsHardwareRT ? t.fps.hwRt : t.fps.noHwRt}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <MemoryStick className="mt-0.5 h-4 w-4 shrink-0 text-white" strokeWidth={1.6} />
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.ramMemory}
              </div>
              <div className="truncate text-xs font-medium text-white">
                {build.ram ? build.ram.name : t.fps.ramDefault}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#8a8a8a]">
                {build.ram
                  ? `${build.ram.capacityGb} ${t.catalog.gb} · ${
                      build.ram.sticks === 1 ? t.fps.singleChannel : t.fps.dualChannel
                    }`
                  : t.fps.ramRecommended}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#1e1e1e] pt-2.5 sm:border-t-0 sm:pt-0 lg:border-l lg:pl-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.avg13Games}
              </div>
              <div className="mt-0.5 font-mono text-2xl font-semibold text-white">
                {avgAcrossGames} <span className="text-xs font-normal text-[#737373]">FPS</span>
              </div>
            </div>
            <div className="text-right font-mono text-[10px] text-[#8a8a8a]">
              <div>
                {t.fps.cpuBoundCount} {cpuBoundCount}/13
              </div>
              <div className={vramIssueCount > 0 ? 'text-white' : ''}>
                {t.fps.vramDeficitCount} {vramIssueCount}/13
              </div>
            </div>
          </div>
        </div>

        {/* Simulation Settings Controls */}
        <div className="border border-[#262626] bg-[#0a0a0a] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-white">
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.fps.graphicsParams}</span>
            </div>
            {!caps.canUseRT && (
              <div className="flex items-center gap-1.5 border border-[#333333] bg-black px-2.5 py-1 text-[11px] text-[#a3a3a3]">
                <AlertTriangle className="h-3.5 w-3.5 text-white" strokeWidth={1.6} />
                <span>{t.fps.noRtBanner(build.gpu.name)}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {/* Resolution */}
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.resolution}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {RESOLUTIONS.map((res) => (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => onChangeSettings({ resolution: res.id })}
                    className={`py-2 text-center text-xs font-medium ${
                      settings.resolution === res.id ? 'cosmos-btn-active' : 'cosmos-btn'
                    }`}
                  >
                    <div>{res.label}</div>
                    <div
                      className={`text-[9px] ${
                        settings.resolution === res.id ? 'text-black/70' : 'text-[#737373]'
                      }`}
                    >
                      {res.sub}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Preset */}
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.qualityPreset}
              </div>
              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4 md:grid-cols-2">
                {PRESET_KEYS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChangeSettings({ preset: p })}
                    className={`py-2 text-xs font-medium ${
                      settings.preset === p ? 'cosmos-btn-active' : 'cosmos-btn'
                    }`}
                  >
                    {t.fps.presets[p]}
                  </button>
                ))}
              </div>
            </div>

            {/* Ray Tracing / Path Tracing */}
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.rayTracing}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {rtOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => onChangeSettings({ rayTracing: opt.id })}
                    className={`py-2 text-[11px] font-medium ${
                      settings.rayTracing === opt.id && !opt.disabled
                        ? 'cosmos-btn-active'
                        : 'cosmos-btn'
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                    title={opt.disabled ? t.fps.unsupportedGpuTooltip : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Upscaler */}
            <div>
              <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                {t.fps.upscaler}
              </div>
              <div className="grid grid-cols-2 gap-1">
                {upscalerOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => onChangeSettings({ upscaler: opt.id })}
                    className={`py-1.5 text-[11px] font-medium ${
                      settings.upscaler === opt.id && !opt.disabled
                        ? 'cosmos-btn-active'
                        : 'cosmos-btn'
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                    title={opt.disabled ? t.fps.dlssTooltip : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {settings.upscaler !== 'off' && (
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {UPSCALER_QUALITY_KEYS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeSettings({ upscalerQuality: q })}
                      className={`py-1 text-[10px] ${
                        settings.upscalerQuality === q
                          ? 'bg-white font-medium text-black'
                          : 'border border-[#262626] bg-black text-[#8a8a8a] hover:text-white'
                      }`}
                    >
                      {t.fps.upscalerQualities[q]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Frame Generation */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                <span>{t.fps.frameGen}</span>
                <Sparkles className="h-3 w-3 text-[#737373]" strokeWidth={1.6} />
              </div>
              <div className="grid grid-cols-2 gap-1">
                {fgOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => onChangeSettings({ frameGen: opt.id })}
                    className={`py-1.5 text-[11px] font-medium ${
                      settings.frameGen === opt.id && !opt.disabled
                        ? 'cosmos-btn-active'
                        : 'cosmos-btn'
                    } disabled:cursor-not-allowed disabled:opacity-30`}
                    title={opt.disabled ? t.fps.fgTooltip : undefined}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 13 Games Benchmark Grid */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {results.map((res) => {
            const fpsBarPct = Math.min(
              100,
              Math.round((res.avgFps / (res.game.isEsports ? 420 : 180)) * 100)
            );
            const lowBarPct = Math.min(
              100,
              Math.round((res.onePercentLow / (res.game.isEsports ? 420 : 180)) * 100)
            );
            const vramPct = Math.min(
              100,
              Math.round((res.estimatedVramGb / build.gpu!.vramGb) * 100)
            );
            const isVramExceeded = res.vramOverflowGb > 0;

            return (
              <div
                key={res.game.id}
                className={`flex flex-col justify-between border p-4 transition-colors ${
                  isVramExceeded
                    ? 'border-white/50 bg-[#0d0d0d]'
                    : 'border-[#242424] bg-[#0a0a0a] hover:border-[#3a3a3a]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">{res.game.title}</h3>
                      <div className="mt-0.5 text-[11px] text-[#737373]">
                        {res.game.genre} · {res.game.engine}
                      </div>
                    </div>
                    <span className="shrink-0 border border-[#262626] bg-black px-2 py-0.5 font-mono text-[10px] text-[#d4d4d4]">
                      {t.fps.ratings[res.rating]}
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono text-3xl font-semibold tracking-tight text-white">
                        {res.avgFps}
                      </span>
                      <span className="font-mono text-[11px] uppercase text-[#737373]">
                        AVG FPS
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-base font-medium text-[#c4c4c4]">
                        {res.onePercentLow}
                      </span>
                      <span className="ml-1.5 font-mono text-[10px] uppercase text-[#737373]">
                        1% LOW
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1">
                    <div className="relative h-1.5 w-full bg-[#1a1a1a]">
                      <div
                        className="absolute left-0 top-0 h-full bg-white transition-all duration-300"
                        style={{ width: `${fpsBarPct}%` }}
                      />
                      <div
                        className="absolute left-0 top-0 h-full bg-[#737373] transition-all duration-300"
                        style={{ width: `${lowBarPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="border border-[#262626] bg-black px-2 py-0.5 font-mono text-[10px] text-white">
                      {t.fps.bottlenecks[res.bottleneck]}
                    </span>
                    {res.rtApplied !== 'off' && (
                      <span className="border border-white/40 bg-[#141414] px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {res.rtApplied === 'pt' ? 'Path Tracing' : 'Ray Tracing'}
                      </span>
                    )}
                    {res.upscalerApplied !== 'off' && (
                      <span className="border border-[#2e2e2e] bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#d4d4d4]">
                        {res.upscalerApplied.toUpperCase()}
                      </span>
                    )}
                    {res.frameGenApplied !== 'off' && (
                      <span className="border border-[#2e2e2e] bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#d4d4d4]">
                        {res.frameGenApplied === 'dlss-mfg'
                          ? 'DLSS 4 MFG'
                          : res.frameGenApplied === 'dlss-fg'
                            ? 'DLSS FG'
                            : 'FSR FG'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3.5 border-t border-[#1c1c1c] pt-2.5">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="flex items-center gap-1 text-[#8a8a8a]">
                      <HardDrive className="h-3 w-3" strokeWidth={1.6} />
                      VRAM
                    </span>
                    <span className={isVramExceeded ? 'font-semibold text-white' : 'text-[#a3a3a3]'}>
                      {res.estimatedVramGb} / {build.gpu!.vramGb} {t.catalog.gb}
                      {isVramExceeded ? ` (${t.fps.overLimit(res.vramOverflowGb)})` : ''}
                    </span>
                  </div>
                  <div className="mt-1 h-1 w-full bg-[#1a1a1a]">
                    <div
                      className={`h-full transition-all duration-300 ${
                        isVramExceeded ? 'bg-white' : 'bg-[#666666]'
                      }`}
                      style={{ width: `${vramPct}%` }}
                    />
                  </div>

                  {res.warnings.length > 0 ? (
                    <div className="mt-2 space-y-1">
                      {res.warnings.map((w, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-1.5 text-[11px] leading-snug text-[#d4d4d4]"
                        >
                          <AlertTriangle
                            className="mt-0.5 h-3 w-3 shrink-0 text-white"
                            strokeWidth={1.6}
                          />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    res.game.note && (
                      <p className="mt-2 text-[11px] leading-snug text-[#666666]">
                        {res.game.note}
                      </p>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
