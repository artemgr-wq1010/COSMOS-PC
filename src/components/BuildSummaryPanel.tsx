import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Gauge,
  Info,
  X,
  Zap,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  CompatibilityReport,
  ComponentCategory,
  PcBuild,
} from '../types/hardware';
import { AppLanguage } from '../types/settings';
import { CATEGORIES, getSelectedName } from './categoryMeta';

interface BuildSummaryPanelProps {
  language: AppLanguage;
  build: PcBuild;
  report: CompatibilityReport;
  activeCategory: ComponentCategory;
  onSelectCategory: (cat: ComponentCategory) => void;
  onInspectCategory: (cat: ComponentCategory) => void;
  onClearCategory: (cat: ComponentCategory) => void;
  onGoToFps: () => void;
}

export const BuildSummaryPanel: React.FC<BuildSummaryPanelProps> = ({
  language,
  build,
  report,
  activeCategory,
  onSelectCategory,
  onInspectCategory,
  onClearCategory,
  onGoToFps,
}) => {
  const t = TRANSLATIONS[language];
  const errorCount = report.issues.filter((i) => i.severity === 'error').length;
  const warningCount = report.issues.filter((i) => i.severity === 'warning').length;

  const psuWattage = build.psu?.wattage ?? 0;
  const loadRatio =
    psuWattage > 0 ? Math.min(100, Math.round((report.estimatedWattageW / psuWattage) * 100)) : 0;

  const bottleneckLabel =
    report.bottleneck.status === 'balanced'
      ? t.summary.bottleneckBalanced
      : report.bottleneck.status === 'cpu-bound'
        ? t.summary.bottleneckCpu(report.bottleneck.percent)
        : report.bottleneck.status === 'gpu-bound'
          ? t.summary.bottleneckGpu(report.bottleneck.percent)
          : t.summary.bottleneckIncomplete;

  return (
    <aside className="flex h-full w-full flex-col border-t border-[#262626] bg-[#050505] lg:border-l lg:border-t-0">
      {/* Compact High-Clarity Top Telemetry Block */}
      <div className="space-y-2.5 border-b border-[#262626] p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-medium text-white">
            {errorCount > 0 ? (
              <AlertCircle className="h-3.5 w-3.5 text-white" strokeWidth={1.7} />
            ) : warningCount > 0 ? (
              <AlertTriangle className="h-3.5 w-3.5 text-[#d4d4d4]" strokeWidth={1.7} />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-white" strokeWidth={1.7} />
            )}
            <span>
              {errorCount > 0
                ? t.summary.errorsFound(errorCount)
                : warningCount > 0
                  ? t.summary.compatibleWithWarnings(warningCount)
                  : t.summary.allCompatible}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#8a8a8a]">{report.completionCount}/8</span>
        </div>

        {/* Power Draw Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-[#8a8a8a]">
              <Zap className="h-3 w-3" strokeWidth={1.7} />
              {report.estimatedWattageW}
              {psuWattage > 0 ? ` / ${psuWattage}` : ''} {t.header.wattUnit}
            </span>
            {report.psuHeadroomPercent !== null && (
              <span className="font-mono text-[10px] text-[#8a8a8a]">
                {report.psuHeadroomPercent >= 0
                  ? t.summary.headroom(report.psuHeadroomPercent)
                  : t.summary.overload}
              </span>
            )}
          </div>
          <div className="h-1 w-full bg-[#1a1a1a]">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${psuWattage > 0 ? loadRatio : 0}%` }}
            />
          </div>
        </div>

        {/* Compact 1-Line CPU + GPU Balance */}
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="flex shrink-0 items-center gap-1 text-[#737373]">
            <Gauge className="h-3 w-3" strokeWidth={1.7} />
            <span>CPU/GPU</span>
          </span>
          <span className="truncate font-medium text-[#e5e5e5]">{bottleneckLabel}</span>
        </div>
      </div>

      {/* Clean 8-Slot Build List + Compatibility Notes */}
      <div className="flex-1 space-y-3 overflow-y-auto p-2.5">
        <div className="space-y-1">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const selectedName = getSelectedName(build, cat.id, language);
            const isActive = activeCategory === cat.id;
            const catMeta = t.categories[cat.id];
            return (
              <div
                key={cat.id}
                className={`group flex items-center gap-1.5 border px-2 py-1.5 transition-colors ${
                  isActive
                    ? 'border-white/75 bg-[#121212]'
                    : 'border-[#1d1d1d] bg-[#0a0a0a] hover:border-[#333333]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${selectedName ? 'text-white' : 'text-[#4a4a4a]'}`}
                    strokeWidth={1.6}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] uppercase tracking-wider text-[#666666]">
                      {catMeta.shortLabel}
                    </div>
                    <div
                      className={`truncate text-[11px] leading-tight ${
                        selectedName ? 'font-medium text-white' : 'text-[#4a4a4a]'
                      }`}
                    >
                      {selectedName ?? t.summary.notSelected}
                    </div>
                  </div>
                </button>

                {selectedName && (
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => onInspectCategory(cat.id)}
                      className="p-1 text-[#666666] transition-colors hover:text-white"
                      title={t.summary.inspectPartTooltip(catMeta.label)}
                    >
                      <Eye className="h-3 w-3" strokeWidth={1.7} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearCategory(cat.id)}
                      className="p-1 text-[#525252] transition-colors hover:text-white"
                      title={t.summary.removePartTooltip}
                    >
                      <X className="h-3 w-3" strokeWidth={1.7} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Compatibility Issues Log */}
        {report.issues.length > 0 && (
          <div className="space-y-1.5 border-t border-[#1e1e1e] pt-2.5">
            <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#737373]">
              {t.summary.diagnostics}
            </div>
            {report.issues.map((issue) => (
              <div
                key={issue.id}
                className={`border p-2 text-[11px] leading-snug ${
                  issue.severity === 'error'
                    ? 'border-white/60 bg-[#141414] text-white'
                    : issue.severity === 'warning'
                      ? 'border-[#3a3a3a] bg-[#0d0d0d] text-[#d4d4d4]'
                      : 'border-[#242424] bg-[#080808] text-[#9a9a9a]'
                }`}
              >
                <div className="flex items-start gap-1.5">
                  {issue.severity === 'error' ? (
                    <AlertCircle className="mt-0.5 h-3 w-3 shrink-0 text-white" strokeWidth={1.6} />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#d4d4d4]" strokeWidth={1.6} />
                  ) : (
                    <Info className="mt-0.5 h-3 w-3 shrink-0 text-[#737373]" strokeWidth={1.6} />
                  )}
                  <div>
                    <div className="font-medium text-white">{issue.title}</div>
                    <div className="mt-0.5 text-[10px] text-[#8a8a8a]">{issue.description}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom FPS CTA */}
      <div className="border-t border-[#262626] p-2.5">
        <button
          type="button"
          onClick={onGoToFps}
          disabled={!build.cpu || !build.gpu}
          className="cosmos-btn-active flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <span>{t.summary.goToFps}</span>
        </button>
      </div>
    </aside>
  );
};
