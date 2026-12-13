import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Heart,
  Layers,
  RotateCcw,
  Send,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
import { BUILD_PRESETS } from '../data/presets';
import { TRANSLATIONS } from '../i18n/translations';
import { BuildPreset } from '../types/hardware';
import { AppLanguage } from '../types/settings';

interface HeaderProps {
  language: AppLanguage;
  activeTab: 'configurator' | 'fps';
  onTabChange: (tab: 'configurator' | 'fps') => void;
  onApplyPreset: (preset: BuildPreset) => void;
  onReset: () => void;
  onCopyBuild: () => void;
  onOpenSettings: () => void;
  copied: boolean;
  completionCount: number;
  estimatedWattageW: number;
}

const TELEGRAM_URL = 'https://t.me/COSMOCPC';
const DONATE_URL = 'https://www.donationalerts.com/r/artem_meit';

const PRESET_EN: Record<string, { name: string; subtitle: string }> = {
  'preset-budget-1080p': {
    name: 'Starter 1080p',
    subtitle: 'Ryzen 5 5600 + RTX 4060 — balanced entry build for Full HD',
  },
  'preset-optimal-1440p': {
    name: 'Optimal 1440p',
    subtitle: 'Ryzen 5 7500F + RTX 4070 Super — silent Fractal North build',
  },
  'preset-esports-x3d': {
    name: 'Esports X3D',
    subtitle: 'Ryzen 7 9800X3D + RX 9070 XT — max competitive frame rates',
  },
  'preset-cosmos-flagship': {
    name: 'COSMOS 4K Flagship',
    subtitle: 'Ryzen 7 9800X3D + RTX 5090 — uncompromising 4K Path Tracing',
  },
  'preset-intel-workstation': {
    name: 'Intel Creator',
    subtitle: 'Core Ultra 9 285K + RTX 5080 — rendering, code & 4K gaming',
  },
};

export const Header: React.FC<HeaderProps> = ({
  language,
  activeTab,
  onTabChange,
  onApplyPreset,
  onReset,
  onCopyBuild,
  onOpenSettings,
  copied,
  completionCount,
  estimatedWattageW,
}) => {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setPresetsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-[#262626] bg-[#000000]/95 px-4 lg:px-6">
      {/* Left: Brand Identity */}
      <div className="flex shrink-0 items-center gap-3 lg:gap-4">
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center border border-white/80 bg-black">
            <div className="h-2 w-2 rounded-full bg-white" />
          </div>
          <div className="whitespace-nowrap leading-none">
            <span className="text-sm font-semibold tracking-[0.22em] text-white">
              COSMOS PC
            </span>
            <span className="ml-2.5 hidden text-[11px] text-[#737373] 2xl:inline">
              {t.brandSubtitle}
            </span>
          </div>
        </div>

        <div className="hidden h-5 w-px bg-[#262626] md:block" />

        {/* Navigation Tabs */}
        <nav className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => onTabChange('configurator')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-medium tracking-wide ${
              activeTab === 'configurator' ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.tabs.configurator}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('fps')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-medium tracking-wide ${
              activeTab === 'fps' ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <Activity className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.tabs.fps}</span>
          </button>
        </nav>
      </div>

      {/* Right: Public Actions + Community Links + Settings */}
      <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
        <div className="mr-1 hidden items-center gap-3 font-mono text-[11px] text-[#8a8a8a] 2xl:flex">
          <span>
            {t.header.parts} <strong className="text-white">{completionCount}/8</strong>
          </span>
          <span className="text-[#333333]">|</span>
          <span>
            {t.header.load}{' '}
            <strong className="text-white">
              {estimatedWattageW} {t.header.wattUnit}
            </strong>
          </span>
        </div>

        {/* Highlighted External Links: Telegram Channel & DonationAlerts */}
        <div className="flex items-center gap-1.5">
          <a
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t.header.telegramTooltip}
            className="cosmos-btn-telegram group flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-medium tracking-wide"
          >
            <Send className="h-3.5 w-3.5 text-[#7dd3fc] transition-transform duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" strokeWidth={1.7} />
            <span className="hidden sm:inline">{t.header.telegram}</span>
            <ArrowUpRight className="hidden h-3 w-3 opacity-65 transition-opacity group-hover:opacity-100 md:inline" strokeWidth={1.8} />
          </a>

          <a
            href={DONATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={t.header.donateTooltip}
            className="cosmos-btn-donate group flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs font-medium tracking-wide"
          >
            <Heart className="h-3.5 w-3.5 text-[#fbbf24] transition-transform duration-150 group-hover:scale-110" strokeWidth={1.8} />
            <span className="hidden sm:inline">{t.header.donate}</span>
            <ArrowUpRight className="hidden h-3 w-3 opacity-65 transition-opacity group-hover:opacity-100 md:inline" strokeWidth={1.8} />
          </a>
        </div>

        <div className="hidden h-5 w-px bg-[#262626] sm:block" />

        {/* Presets Dropdown */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setPresetsOpen((o) => !o)}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium ${
              presetsOpen ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
          >
            <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.header.presets}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${presetsOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.6}
            />
          </button>

          {presetsOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 border border-[#262626] bg-[#0a0a0a] p-1.5 shadow-2xl">
              <div className="px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#737373]">
                {t.header.readyConfigs}
              </div>
              <div className="space-y-1">
                {BUILD_PRESETS.map((preset) => {
                  const localized =
                    language === 'en' && PRESET_EN[preset.id]
                      ? PRESET_EN[preset.id]
                      : { name: preset.name, subtitle: preset.subtitle };
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onApplyPreset(preset);
                        setPresetsOpen(false);
                      }}
                      className="flex w-full flex-col items-start border border-transparent px-2.5 py-2 text-left transition-colors hover:border-[#333333] hover:bg-[#141414]"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="text-xs font-medium text-white">{localized.name}</span>
                        <span className="border border-[#262626] bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#a3a3a3]">
                          {preset.tier}
                        </span>
                      </div>
                      <span className="mt-1 text-[11px] leading-snug text-[#737373]">
                        {localized.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Copy Build Button */}
        <button
          type="button"
          onClick={onCopyBuild}
          className="cosmos-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium"
          title={t.header.copyBuild}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-white" strokeWidth={1.8} />
              <span className="hidden xl:inline">{t.header.copied}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden xl:inline">{t.header.copyBuild}</span>
            </>
          )}
        </button>

        {/* Reset Button */}
        <button
          type="button"
          onClick={onReset}
          className="cosmos-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium"
          title={t.header.reset}
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span className="hidden xl:inline">{t.header.reset}</span>
        </button>

        {/* Settings Menu Button */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="cosmos-btn flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium"
          title={t.header.settings}
          aria-label={t.header.settings}
        >
          <Settings className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span className="hidden sm:inline">{t.header.settings}</span>
        </button>
      </div>
    </header>
  );
};
