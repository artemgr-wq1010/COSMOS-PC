import React from 'react';
import {
  Box,
  Compass,
  Expand,
  Eye,
  EyeOff,
  Fan,
  Search,
  Sun,
  SunDim,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  ComponentCategory,
  PcBuild,
  RgbMode,
  SceneControlsState,
} from '../types/hardware';
import { AppLanguage } from '../types/settings';
import { CATEGORIES, getSelectedName } from './categoryMeta';

interface ViewportControlsProps {
  language: AppLanguage;
  build: PcBuild;
  controls: SceneControlsState;
  onChange: (patch: Partial<SceneControlsState>) => void;
}

const RGB_KEYS: RgbMode[] = ['off', 'white', 'ice', 'amber', 'cosmic', 'spectrum'];

export const ViewportControls: React.FC<ViewportControlsProps> = ({
  language,
  build,
  controls,
  onChange,
}) => {
  const t = TRANSLATIONS[language];
  const inspectedName = getSelectedName(build, controls.inspectTarget, language);
  const hasComponent = (cat: ComponentCategory) => Boolean(getSelectedName(build, cat, language));

  return (
    <>
      {/* Top Left Overlay: View Mode Switcher & Inspect Target Selector */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex max-w-[calc(100%-2rem)] flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange({ viewMode: 'assembly' })}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
              controls.viewMode === 'assembly' ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <Box className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.viewport.fullPc}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ viewMode: 'inspect' })}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
              controls.viewMode === 'inspect' ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.viewport.inspectPart}</span>
          </button>
        </div>

        {/* Component Inspect Selector Strip */}
        {controls.viewMode === 'inspect' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 border border-[#262626] bg-[#0a0a0a]/90 p-1 backdrop-blur-md">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const available = hasComponent(cat.id);
              const active = controls.inspectTarget === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  disabled={!available}
                  onClick={() => onChange({ inspectTarget: cat.id })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-black'
                      : available
                        ? 'text-[#d4d4d4] hover:bg-[#1a1a1a] hover:text-white'
                        : 'cursor-not-allowed text-[#404040]'
                  }`}
                >
                  <Icon className="h-3 w-3" strokeWidth={1.6} />
                  <span>{t.categories[cat.id].shortLabel}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Inspection Caption */}
        {controls.viewMode === 'inspect' && (
          <div className="pointer-events-none inline-flex items-center gap-2 self-start border border-[#262626] bg-black/80 px-2.5 py-1 text-[11px] text-[#a3a3a3]">
            <span className="uppercase tracking-wider text-[#737373]">{t.viewport.inspecting}</span>
            <span className="font-medium text-white">
              {inspectedName ?? t.viewport.notSelected}
            </span>
          </div>
        )}
      </div>

      {/* Bottom Interactive Controls */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex flex-wrap items-end justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {controls.viewMode === 'assembly' && (
            <>
              <button
                type="button"
                onClick={() => onChange({ sideGlassOpen: !controls.sideGlassOpen })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
                  controls.sideGlassOpen ? 'cosmos-btn-active' : 'cosmos-btn'
                }`}
              >
                {controls.sideGlassOpen ? (
                  <EyeOff className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {controls.sideGlassOpen ? t.viewport.putGlassOn : t.viewport.removeGlass}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChange({ exploded: !controls.exploded })}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
                  controls.exploded ? 'cosmos-btn-active' : 'cosmos-btn'
                }`}
              >
                <Expand className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{t.viewport.exploded}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onChange({ fansSpinning: !controls.fansSpinning })}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${
              controls.fansSpinning ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <Fan
              className={`h-3.5 w-3.5 ${controls.fansSpinning ? 'animate-spin' : ''}`}
              style={{ animationDuration: '3.5s' }}
              strokeWidth={1.6}
            />
            <span>{t.viewport.fans}</span>
          </button>

          <button
            type="button"
            onClick={() => onChange({ cameraResetNonce: controls.cameraResetNonce + 1 })}
            className="cosmos-btn flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium"
            title={t.viewport.resetCamera}
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">{t.viewport.resetCamera}</span>
          </button>
        </div>

        {/* RGB Lighting Mode Selector */}
        <div className="pointer-events-auto flex max-w-full flex-wrap items-center gap-1 border border-[#262626] bg-[#0a0a0a]/90 p-1 backdrop-blur-md">
          <div className="flex items-center gap-1 px-2 text-[11px] text-[#737373]">
            {controls.rgbMode === 'off' ? (
              <SunDim className="h-3.5 w-3.5" strokeWidth={1.6} />
            ) : (
              <Sun className="h-3.5 w-3.5 text-white" strokeWidth={1.6} />
            )}
            <span className="hidden sm:inline">{t.viewport.lighting}</span>
          </div>
          {RGB_KEYS.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ rgbMode: mode })}
              className={`px-2 py-1 text-[11px] font-medium transition-colors ${
                controls.rgbMode === mode
                  ? 'bg-white text-black'
                  : 'text-[#a3a3a3] hover:bg-[#171717] hover:text-white'
              }`}
            >
              {t.viewport.rgbModes[mode]}
            </button>
          ))}
        </div>
      </div>

      {/* Subtle Orbit Hint */}
      <div className="pointer-events-none absolute right-4 top-4 z-10 hidden border border-[#262626]/80 bg-black/70 px-2.5 py-1 font-mono text-[10px] tracking-wide text-[#737373] sm:block">
        {t.viewport.orbitHint}
      </div>
    </>
  );
};
