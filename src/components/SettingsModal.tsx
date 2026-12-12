import React, { useEffect } from 'react';
import {
  Activity,
  Globe,
  Orbit,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  AppLanguage,
  AppSettings,
  DEFAULT_APP_SETTINGS,
  GraphicsQuality,
  StudioLightTone,
} from '../types/settings';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onChange: (patch: Partial<AppSettings>) => void;
  onReset: () => void;
  onClose: () => void;
}

const ToggleRow: React.FC<{
  title: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: () => void;
}> = ({ title, description, checked, disabled = false, onToggle }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onToggle}
    className={`flex w-full items-center justify-between gap-4 border px-3 py-2.5 text-left transition-colors ${
      disabled
        ? 'cursor-not-allowed border-[#1c1c1c] bg-[#060606] opacity-40'
        : 'border-[#242424] bg-[#0a0a0a] hover:border-[#404040] hover:bg-[#111111]'
    }`}
  >
    <div className="min-w-0">
      <div className="text-xs font-medium text-white">{title}</div>
      <div className="mt-0.5 text-[11px] leading-snug text-[#737373]">{description}</div>
    </div>
    <div
      className={`relative h-5 w-9 shrink-0 border transition-colors ${
        checked ? 'border-white bg-white' : 'border-[#404040] bg-black'
      }`}
    >
      <div
        className={`absolute top-0.5 h-3.5 w-3.5 transition-all ${
          checked ? 'left-[18px] bg-black' : 'left-0.5 bg-[#737373]'
        }`}
      />
    </div>
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onChange,
  onReset,
  onClose,
}) => {
  const t = TRANSLATIONS[settings.language].settings;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const qualityList: GraphicsQuality[] = ['ultra', 'high', 'standard'];
  const tones: StudioLightTone[] = ['neutral', 'cool', 'warm'];

  const handleSelectQuality = (q: GraphicsQuality) => {
    if (q === 'ultra') {
      onChange({ graphicsQuality: 'ultra', ambientOcclusion: true, bloomEnabled: true });
    } else if (q === 'high') {
      onChange({ graphicsQuality: 'high', ambientOcclusion: true, bloomEnabled: true });
    } else {
      onChange({ graphicsQuality: 'standard', ambientOcclusion: false, bloomEnabled: false });
    }
  };

  const isModified =
    JSON.stringify(settings) !== JSON.stringify(DEFAULT_APP_SETTINGS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.title}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col border border-[#262626] bg-[#080808] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-4 w-4 text-white" strokeWidth={1.6} />
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-white">{t.title}</h2>
              <p className="text-[11px] text-[#737373]">{t.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cosmos-btn p-1.5"
            aria-label={t.done}
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* 1. Interface Language */}
          <section>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
              <Globe className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.languageLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'ru' as AppLanguage, label: 'Русский', code: 'RU' },
                  { id: 'en' as AppLanguage, label: 'English', code: 'EN' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => onChange({ language: lang.id })}
                  className={`flex items-center justify-between px-3.5 py-2.5 text-xs font-medium ${
                    settings.language === lang.id ? 'cosmos-btn-active' : 'cosmos-btn'
                  }`}
                >
                  <span>{lang.label}</span>
                  <span
                    className={`font-mono text-[10px] ${
                      settings.language === lang.id ? 'text-black/70' : 'text-[#737373]'
                    }`}
                  >
                    {lang.code}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. 3D Graphics Quality */}
          <section className="border-t border-[#1d1d1d] pt-4">
            <div className="mb-1 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.graphicsLabel}</span>
            </div>
            <p className="mb-2.5 text-[11px] text-[#666666]">{t.graphicsDesc}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {qualityList.map((q) => {
                const tier = t.qualityTiers[q];
                const active = settings.graphicsQuality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSelectQuality(q)}
                    className={`flex flex-col items-start border p-3 text-left transition-colors ${
                      active
                        ? 'border-white bg-white text-black'
                        : 'border-[#262626] bg-[#0a0a0a] text-white hover:border-[#404040] hover:bg-[#121212]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{tier.title}</span>
                      <span
                        className={`border px-1.5 py-0.5 font-mono text-[9px] ${
                          active
                            ? 'border-black/25 bg-black/10 text-black'
                            : 'border-[#2e2e2e] bg-black text-[#a3a3a3]'
                        }`}
                      >
                        {tier.badge}
                      </span>
                    </div>
                    <p
                      className={`mt-1.5 text-[10px] leading-relaxed ${
                        active ? 'text-black/75' : 'text-[#737373]'
                      }`}
                    >
                      {tier.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Studio Lighting Tone */}
          <section className="border-t border-[#1d1d1d] pt-4">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
              <Sun className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.lightingToneLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {tones.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => onChange({ studioLightTone: tone })}
                  className={`py-2 text-xs font-medium ${
                    settings.studioLightTone === tone ? 'cosmos-btn-active' : 'cosmos-btn'
                  }`}
                >
                  {t.lightingTones[tone]}
                </button>
              ))}
            </div>
          </section>

          {/* 4. Visual Effects & Camera Toggles */}
          <section className="border-t border-[#1d1d1d] pt-4">
            <div className="mb-2.5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
              <Orbit className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.effectsLabel}</span>
            </div>
            <div className="space-y-2">
              <ToggleRow
                title={t.aoTitle}
                description={t.aoDesc}
                checked={settings.ambientOcclusion && settings.graphicsQuality !== 'standard'}
                disabled={settings.graphicsQuality === 'standard'}
                onToggle={() => onChange({ ambientOcclusion: !settings.ambientOcclusion })}
              />
              <ToggleRow
                title={t.bloomTitle}
                description={t.bloomDesc}
                checked={settings.bloomEnabled}
                onToggle={() => onChange({ bloomEnabled: !settings.bloomEnabled })}
              />
              <ToggleRow
                title={t.starfieldTitle}
                description={t.starfieldDesc}
                checked={settings.starfieldEnabled}
                onToggle={() => onChange({ starfieldEnabled: !settings.starfieldEnabled })}
              />
              <ToggleRow
                title={t.autoRotateTitle}
                description={t.autoRotateDesc}
                checked={settings.autoRotate}
                onToggle={() => onChange({ autoRotate: !settings.autoRotate })}
              />
              <ToggleRow
                title={t.fpsMonitorTitle}
                description={t.fpsMonitorDesc}
                checked={settings.showViewportFps}
                onToggle={() => onChange({ showViewportFps: !settings.showViewportFps })}
              />
            </div>
          </section>

          {/* 5. Temperature Units */}
          <section className="border-t border-[#1d1d1d] pt-4">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#8a8a8a]">
              <Thermometer className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.tempUnitLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChange({ temperatureUnit: 'C' })}
                className={`py-2 text-xs font-medium ${
                  settings.temperatureUnit === 'C' ? 'cosmos-btn-active' : 'cosmos-btn'
                }`}
              >
                {t.celsius}
              </button>
              <button
                type="button"
                onClick={() => onChange({ temperatureUnit: 'F' })}
                className={`py-2 text-xs font-medium ${
                  settings.temperatureUnit === 'F' ? 'cosmos-btn-active' : 'cosmos-btn'
                }`}
              >
                {t.fahrenheit}
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#262626] bg-[#050505] px-5 py-3.5">
          <button
            type="button"
            disabled={!isModified}
            onClick={onReset}
            className="cosmos-btn flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.resetDefaults}</span>
          </button>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 font-mono text-[10px] text-[#737373] sm:inline-flex">
              <Activity className="h-3 w-3" strokeWidth={1.6} />
              {settings.graphicsQuality.toUpperCase()}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="cosmos-btn-active px-5 py-1.5 text-xs font-semibold"
            >
              {t.done}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
