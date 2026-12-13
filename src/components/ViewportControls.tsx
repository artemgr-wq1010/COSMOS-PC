import React from 'react';
import {
  Box,
  Compass,
  Expand,
  Eye,
  EyeOff,
  Fan,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Search,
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
  leftOpen: boolean;
  rightOpen: boolean;
  isFocusMode: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onToggleFocus: () => void;
}

const RGB_SWATCHES: { key: RgbMode; bg: string; ring?: boolean }[] = [
  { key: 'off', bg: '#1a1a1a', ring: true },
  { key: 'white', bg: '#ffffff' },
  { key: 'ice', bg: '#7dd3fc' },
  { key: 'amber', bg: '#fbbf24' },
  { key: 'cosmic', bg: '#a78bfa' },
  {
    key: 'spectrum',
    bg: 'conic-gradient(from 0deg, #f43f5e, #f59e0b, #22c55e, #38bdf8, #a855f7, #f43f5e)',
  },
];

export const ViewportControls: React.FC<ViewportControlsProps> = ({
  language,
  build,
  controls,
  onChange,
  leftOpen,
  rightOpen,
  isFocusMode,
  onToggleLeft,
  onToggleRight,
  onToggleFocus,
}) => {
  const t = TRANSLATIONS[language];
  const inspectedName = getSelectedName(build, controls.inspectTarget, language);
  const hasComponent = (cat: ComponentCategory) => Boolean(getSelectedName(build, cat, language));

  return (
    <>
      {/* Top Minimal Bar: Panel Toggles, View Switcher & Fullscreen 3D Focus */}
      <div className="pointer-events-none absolute left-3 right-3 top-3 z-10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          {/* Top-Left: Toggle Catalog + Mode Segmented Switcher */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleLeft}
              title={t.viewport.toggleCatalog}
              className={`hidden h-8 w-8 items-center justify-center lg:flex ${
                leftOpen ? 'cosmos-btn text-white' : 'cosmos-btn-active'
              }`}
            >
              <PanelLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>

            <div className="flex items-center border border-[#262626] bg-[#0a0a0a]/90 p-0.5 backdrop-blur-md">
              <button
                type="button"
                onClick={() => onChange({ viewMode: 'assembly' })}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium transition-colors ${
                  controls.viewMode === 'assembly'
                    ? 'bg-white text-black'
                    : 'text-[#a3a3a3] hover:text-white'
                }`}
              >
                <Box className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{t.viewport.fullPc}</span>
              </button>

              <button
                type="button"
                onClick={() => onChange({ viewMode: 'inspect' })}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium transition-colors ${
                  controls.viewMode === 'inspect'
                    ? 'bg-white text-black'
                    : 'text-[#a3a3a3] hover:text-white'
                }`}
              >
                <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{t.viewport.inspectPart}</span>
              </button>
            </div>
          </div>

          {/* Top-Right: 1-Click Full 3D Focus + Toggle Summary */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleFocus}
              title={isFocusMode ? t.viewport.exitFocus3d : t.viewport.focus3d}
              className={`hidden h-8 items-center gap-1.5 px-2.5 text-[11px] font-medium lg:flex ${
                isFocusMode ? 'cosmos-btn-active' : 'cosmos-btn text-[#d4d4d4]'
              }`}
            >
              {isFocusMode ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>{t.viewport.exitFocus3d}</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span className="hidden xl:inline">{t.viewport.focus3d}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleRight}
              title={t.viewport.toggleSummary}
              className={`hidden h-8 w-8 items-center justify-center lg:flex ${
                rightOpen ? 'cosmos-btn text-white' : 'cosmos-btn-active'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </div>
        </div>

        {/* Compact Component Inspect Strip (only shown in Inspect Mode) */}
        {controls.viewMode === 'inspect' && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 self-start border border-[#262626] bg-[#0a0a0a]/90 p-1 backdrop-blur-md">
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
                  className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'bg-white text-black'
                      : available
                        ? 'text-[#b8b8b8] hover:bg-[#1a1a1a] hover:text-white'
                        : 'cursor-not-allowed text-[#404040]'
                  }`}
                >
                  <Icon className="h-3 w-3" strokeWidth={1.6} />
                  <span>{t.categories[cat.id].shortLabel}</span>
                </button>
              );
            })}
            {inspectedName && (
              <>
                <span className="mx-1 h-4 w-px bg-[#262626]" />
                <span className="max-w-[200px] truncate px-1.5 text-[11px] font-medium text-white">
                  {inspectedName}
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Single Sleek Centered Bottom Dock (minimalist, unobstructed 3D stage!) */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex justify-center">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 border border-[#262626] bg-[#080808]/90 px-1.5 py-1 shadow-2xl backdrop-blur-md">
          {controls.viewMode === 'assembly' && (
            <>
              <button
                type="button"
                onClick={() => onChange({ sideGlassOpen: !controls.sideGlassOpen })}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  controls.sideGlassOpen
                    ? 'bg-white text-black'
                    : 'text-[#d4d4d4] hover:bg-[#1a1a1a] hover:text-white'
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
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  controls.exploded
                    ? 'bg-white text-black'
                    : 'text-[#d4d4d4] hover:bg-[#1a1a1a] hover:text-white'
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
            className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium transition-colors ${
              controls.fansSpinning
                ? 'bg-white text-black'
                : 'text-[#d4d4d4] hover:bg-[#1a1a1a] hover:text-white'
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
            className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#d4d4d4] transition-colors hover:bg-[#1a1a1a] hover:text-white"
            title={t.viewport.resetCamera}
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span className="hidden sm:inline">{t.viewport.resetCamera}</span>
          </button>

          <div className="mx-1 h-4 w-px bg-[#262626]" />

          {/* Compact RGB Color Swatch Dots (clean visual selector instead of 7 verbose labels!) */}
          <div className="flex items-center gap-1.5 px-1.5">
            {RGB_SWATCHES.map((sw) => {
              const active = controls.rgbMode === sw.key;
              return (
                <button
                  key={sw.key}
                  type="button"
                  onClick={() => onChange({ rgbMode: sw.key })}
                  title={`${t.viewport.lighting}: ${t.viewport.rgbModes[sw.key]}`}
                  aria-label={t.viewport.rgbModes[sw.key]}
                  className={`relative h-4 w-4 rounded-full transition-transform ${
                    active
                      ? 'scale-115 ring-2 ring-white ring-offset-2 ring-offset-black'
                      : 'opacity-70 hover:scale-110 hover:opacity-100'
                  }`}
                  style={{
                    background: sw.bg,
                    border: sw.ring ? '1px solid #525252' : '1px solid rgba(255,255,255,0.2)',
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
