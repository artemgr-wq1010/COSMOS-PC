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

  const bottleneckDetail =
    language === 'en'
      ? report.bottleneck.status === 'incomplete'
        ? t.summary.bottleneckIncompleteDetail
        : report.bottleneck.status === 'balanced'
          ? 'CPU and GPU performance are cleanly matched with minimal overhead.'
          : report.bottleneck.status === 'cpu-bound'
            ? 'Your CPU may cap maximum GPU output at 1080p and in esports titles.'
            : 'Strong CPU headroom relative to the selected GPU — ideal for future GPU upgrades.'
      : report.bottleneck.detail;

  return (
    <aside className="flex h-full w-full flex-col border-t border-[#262626] bg-[#050505] lg:border-l lg:border-t-0">
      {/* Top Status Bar */}
      <div className="border-b border-[#262626] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#737373]">
            {t.summary.title}
          </span>
          <span className="font-mono text-[11px] text-[#a3a3a3]">{report.completionCount}/8</span>
        </div>

        {/* Compatibility Badge */}
        <div
          className={`mt-2.5 flex items-center gap-2 border px-2.5 py-2 text-xs ${
            errorCount > 0
              ? 'border-white/50 bg-[#141414] text-white'
              : warningCount > 0
                ? 'border-[#3a3a3a] bg-[#0e0e0e] text-[#e5e5e5]'
                : 'border-[#262626] bg-[#0a0a0a] text-white'
          }`}
        >
          {errorCount > 0 ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-white" strokeWidth={1.6} />
          ) : warningCount > 0 ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#d4d4d4]" strokeWidth={1.6} />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-white" strokeWidth={1.6} />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-medium leading-tight">
              {errorCount > 0
                ? t.summary.errorsFound(errorCount)
                : warningCount > 0
                  ? t.summary.compatibleWithWarnings(warningCount)
                  : t.summary.allCompatible}
            </p>
          </div>
        </div>

        {/* Power & PSU Headroom */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-[#8a8a8a]">
              <Zap className="h-3.5 w-3.5" strokeWidth={1.6} />
              {t.summary.powerDraw}
            </span>
            <span className="font-mono text-white">
              {report.estimatedWattageW} {t.header.wattUnit}
              {psuWattage > 0 ? ` / ${psuWattage} ${t.header.wattUnit}` : ''}
            </span>
          </div>
          <div className="h-1 w-full bg-[#1a1a1a]">
            <div
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${psuWattage > 0 ? loadRatio : 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] text-[#737373]">
            <span>
              {t.summary.recommendedPsu} {report.recommendedPsuW} {t.header.wattUnit}
            </span>
            {report.psuHeadroomPercent !== null && (
              <span className="font-mono">
                {report.psuHeadroomPercent >= 0
                  ? t.summary.headroom(report.psuHeadroomPercent)
                  : t.summary.overload}
              </span>
            )}
          </div>
        </div>

        {/* CPU + GPU Balance */}
        <div className="mt-3 border-t border-[#1c1c1c] pt-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-[#8a8a8a]">
              <Gauge className="h-3.5 w-3.5" strokeWidth={1.6} />
              {t.summary.cpuGpuBalance}
            </span>
            <span className="font-medium text-white">{bottleneckLabel}</span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#737373]">{bottleneckDetail}</p>
        </div>
      </div>

      {/* Scrollable Component List & Issues */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3.5">
        <div className="space-y-1">
          <div className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#737373]">
            {t.summary.systemParts}
          </div>
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const selectedName = getSelectedName(build, cat.id, language);
            const isActive = activeCategory === cat.id;
            const catMeta = t.categories[cat.id];
            return (
              <div
                key={cat.id}
                className={`group flex items-center gap-2 border px-2.5 py-2 transition-colors ${
                  isActive
                    ? 'border-white/70 bg-[#121212]'
                    : 'border-[#1f1f1f] bg-[#0a0a0a] hover:border-[#333333]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${selectedName ? 'text-white' : 'text-[#525252]'}`}
                    strokeWidth={1.6}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] uppercase tracking-wider text-[#737373]">
                      {catMeta.shortLabel}
                    </div>
                    <div
                      className={`truncate text-xs ${
                        selectedName ? 'font-medium text-white' : 'text-[#525252]'
                      }`}
                    >
                      {selectedName ?? t.summary.notSelected}
                    </div>
                  </div>
                </button>

                {selectedName && (
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onInspectCategory(cat.id)}
                      className="p-1 text-[#737373] transition-colors hover:text-white"
                      title={t.summary.inspectPartTooltip(catMeta.label)}
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearCategory(cat.id)}
                      className="p-1 text-[#525252] transition-colors hover:text-white"
                      title={t.summary.removePartTooltip}
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Compatibility Issues Log */}
        {report.issues.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#737373]">
              {t.summary.diagnostics}
            </div>
            {report.issues.map((issue) => (
              <div
                key={issue.id}
                className={`border p-2.5 text-[11px] leading-relaxed ${
                  issue.severity === 'error'
                    ? 'border-white/60 bg-[#141414] text-white'
                    : issue.severity === 'warning'
                      ? 'border-[#3a3a3a] bg-[#0d0d0d] text-[#d4d4d4]'
                      : 'border-[#242424] bg-[#080808] text-[#9a9a9a]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {issue.severity === 'error' ? (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white" strokeWidth={1.6} />
                  ) : issue.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4d4d4]" strokeWidth={1.6} />
                  ) : (
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#737373]" strokeWidth={1.6} />
                  )}
                  <div>
                    <div className="font-medium text-white">{issue.title}</div>
                    <div className="mt-0.5 text-[#8a8a8a]">{issue.description}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Action */}
      <div className="border-t border-[#262626] p-3.5">
        <button
          type="button"
          onClick={onGoToFps}
          disabled={!build.cpu || !build.gpu}
          className="cosmos-btn-active flex w-full items-center justify-center gap-2 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <span>{t.summary.goToFps}</span>
        </button>
      </div>
    </aside>
  );
};
