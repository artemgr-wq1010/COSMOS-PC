import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BUILD_PRESETS,
  CASES,
  COOLERS,
  CPUS,
  GPUS,
  MOTHERBOARDS,
  PSUS,
  RAM_KITS,
  STORAGES,
} from './data';
import { evaluateCompatibility } from './engines/compatibility';
import {
  BuildPreset,
  CaseComponent,
  ComponentCategory,
  CoolerComponent,
  CpuComponent,
  FpsSimSettings,
  GpuComponent,
  MotherboardComponent,
  PcBuild,
  PsuComponent,
  RamComponent,
  SceneControlsState,
  StorageComponent,
} from './types/hardware';
import {
  AppSettings,
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  saveAppSettings,
} from './types/settings';
import { BuildSummaryPanel } from './components/BuildSummaryPanel';
import { formatBuildAsText } from './components/categoryMeta';
import { ComponentCatalog } from './components/ComponentCatalog';
import { FpsSimulatorView } from './components/FpsSimulatorView';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { ViewportControls } from './components/ViewportControls';
import { SceneCanvas } from './scene/SceneCanvas';

function resolvePresetToBuild(preset: BuildPreset): PcBuild {
  const { componentIds } = preset;
  return {
    cpu: CPUS.find((c) => c.id === componentIds.cpu) ?? null,
    gpu: GPUS.find((g) => g.id === componentIds.gpu) ?? null,
    motherboard: MOTHERBOARDS.find((m) => m.id === componentIds.motherboard) ?? null,
    ram: RAM_KITS.find((r) => r.id === componentIds.ram) ?? null,
    cooler: COOLERS.find((cl) => cl.id === componentIds.cooler) ?? null,
    storage: STORAGES.find((s) => s.id === componentIds.storage) ?? null,
    psu: PSUS.find((p) => p.id === componentIds.psu) ?? null,
    pcCase: CASES.find((cs) => cs.id === componentIds.pcCase) ?? null,
  };
}

const EMPTY_BUILD: PcBuild = {
  cpu: null,
  gpu: null,
  motherboard: null,
  ram: null,
  cooler: null,
  storage: null,
  psu: null,
  pcCase: null,
};

export const App: React.FC = () => {
  const [build, setBuild] = useState<PcBuild>(() => resolvePresetToBuild(BUILD_PRESETS[3]));
  const [activeTab, setActiveTab] = useState<'configurator' | 'fps'>('configurator');
  const [activeCategory, setActiveCategory] = useState<ComponentCategory>('gpu');
  const [copied, setCopied] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);

  const isFocusMode = !leftOpen && !rightOpen;
  const handleToggleFocus = useCallback(() => {
    if (!leftOpen && !rightOpen) {
      setLeftOpen(true);
      setRightOpen(true);
    } else {
      setLeftOpen(false);
      setRightOpen(false);
    }
  }, [leftOpen, rightOpen]);

  const handleSelectCategoryFromSummary = useCallback((cat: ComponentCategory) => {
    setActiveCategory(cat);
    setLeftOpen(true);
  }, []);

  // Settings persisted to localStorage (defaults to maximum Ultra graphics!)
  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    saveAppSettings(appSettings);
    document.documentElement.lang = appSettings.language;
    document.title =
      appSettings.language === 'en'
        ? 'COSMOS PC — Interactive 3D PC Configurator & FPS Simulator'
        : 'COSMOS PC — Интерактивный 3D-конфигуратор ПК и симулятор FPS';
  }, [appSettings]);

  const [sceneControls, setSceneControls] = useState<SceneControlsState>({
    viewMode: 'assembly',
    inspectTarget: 'gpu',
    sideGlassOpen: false,
    exploded: false,
    rgbMode: 'white',
    fansSpinning: true,
    cameraResetNonce: 0,
  });

  const [fpsSettings, setFpsSettings] = useState<FpsSimSettings>({
    resolution: '1440p',
    preset: 'ultra',
    rayTracing: 'off',
    upscaler: 'off',
    upscalerQuality: 'quality',
    frameGen: 'off',
  });

  const compatReport = useMemo(() => evaluateCompatibility(build), [build]);

  const handlePatchSettings = useCallback((patch: Partial<AppSettings>) => {
    setAppSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetSettings = useCallback(() => {
    setAppSettings(DEFAULT_APP_SETTINGS);
  }, []);

  const handlePatchScene = useCallback((patch: Partial<SceneControlsState>) => {
    setSceneControls((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePickComponent = useCallback(
    (
      cat: ComponentCategory,
      item:
        | CpuComponent
        | GpuComponent
        | MotherboardComponent
        | RamComponent
        | CoolerComponent
        | StorageComponent
        | PsuComponent
        | CaseComponent
    ) => {
      setBuild((prev) => {
        switch (cat) {
          case 'cpu':
            return { ...prev, cpu: item as CpuComponent };
          case 'gpu':
            return { ...prev, gpu: item as GpuComponent };
          case 'motherboard':
            return { ...prev, motherboard: item as MotherboardComponent };
          case 'ram':
            return { ...prev, ram: item as RamComponent };
          case 'cooler':
            return { ...prev, cooler: item as CoolerComponent };
          case 'storage':
            return { ...prev, storage: item as StorageComponent };
          case 'psu':
            return { ...prev, psu: item as PsuComponent };
          case 'case':
            return { ...prev, pcCase: item as CaseComponent };
        }
      });
    },
    []
  );

  const handleClearCategory = useCallback((cat: ComponentCategory) => {
    setBuild((prev) => {
      switch (cat) {
        case 'cpu':
          return { ...prev, cpu: null };
        case 'gpu':
          return { ...prev, gpu: null };
        case 'motherboard':
          return { ...prev, motherboard: null };
        case 'ram':
          return { ...prev, ram: null };
        case 'cooler':
          return { ...prev, cooler: null };
        case 'storage':
          return { ...prev, storage: null };
        case 'psu':
          return { ...prev, psu: null };
        case 'case':
          return { ...prev, pcCase: null };
      }
    });
  }, []);

  const handleInspectComponent = useCallback(
    (
      cat: ComponentCategory,
      item:
        | CpuComponent
        | GpuComponent
        | MotherboardComponent
        | RamComponent
        | CoolerComponent
        | StorageComponent
        | PsuComponent
        | CaseComponent
    ) => {
      handlePickComponent(cat, item);
      setSceneControls((prev) => ({
        ...prev,
        viewMode: 'inspect',
        inspectTarget: cat,
      }));
    },
    [handlePickComponent]
  );

  const handleInspectCategory = useCallback((cat: ComponentCategory) => {
    setSceneControls((prev) => ({
      ...prev,
      viewMode: 'inspect',
      inspectTarget: cat,
    }));
  }, []);

  const handleApplyPreset = useCallback((preset: BuildPreset) => {
    setBuild(resolvePresetToBuild(preset));
    setSceneControls((prev) => ({
      ...prev,
      viewMode: 'assembly',
      exploded: false,
    }));
  }, []);

  const handleReset = useCallback(() => {
    setBuild(EMPTY_BUILD);
    setSceneControls((prev) => ({
      ...prev,
      viewMode: 'assembly',
      exploded: false,
    }));
  }, []);

  const handleCopyBuild = useCallback(async () => {
    const text = formatBuildAsText(build, compatReport.estimatedWattageW, appSettings.language);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }, [build, compatReport.estimatedWattageW, appSettings.language]);

  const handlePatchFps = useCallback((patch: Partial<FpsSimSettings>) => {
    setFpsSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black text-white">
      <Header
        language={appSettings.language}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onApplyPreset={handleApplyPreset}
        onReset={handleReset}
        onCopyBuild={handleCopyBuild}
        onOpenSettings={() => setSettingsOpen(true)}
        copied={copied}
        completionCount={compatReport.completionCount}
        estimatedWattageW={compatReport.estimatedWattageW}
      />

      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {activeTab === 'configurator' ? (
          <div className="flex h-full w-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
            {/* Left: Clean Collapsible Component Catalog */}
            {leftOpen && (
              <div className="h-[44vh] shrink-0 lg:h-full lg:w-[306px] xl:w-[326px]">
                <ComponentCatalog
                  language={appSettings.language}
                  build={build}
                  activeCategory={activeCategory}
                  onSelectCategory={setActiveCategory}
                  onPickComponent={handlePickComponent}
                  onInspectComponent={handleInspectComponent}
                />
              </div>
            )}

            {/* Center: Expansive Pure Black Cosmic 3D Viewport */}
            <section className="relative min-h-[420px] min-w-0 flex-1 overflow-hidden bg-black lg:min-h-0">
              <SceneCanvas
                build={build}
                controls={sceneControls}
                settings={appSettings}
                estimatedWattageW={compatReport.estimatedWattageW}
              />
              <ViewportControls
                language={appSettings.language}
                build={build}
                controls={sceneControls}
                onChange={handlePatchScene}
                leftOpen={leftOpen}
                rightOpen={rightOpen}
                isFocusMode={isFocusMode}
                onToggleLeft={() => setLeftOpen((v) => !v)}
                onToggleRight={() => setRightOpen((v) => !v)}
                onToggleFocus={handleToggleFocus}
              />
            </section>

            {/* Right: Compact Collapsible Build Summary */}
            {rightOpen && (
              <div className="shrink-0 lg:h-full lg:w-[250px] xl:w-[266px]">
                <BuildSummaryPanel
                  language={appSettings.language}
                  build={build}
                  report={compatReport}
                  activeCategory={activeCategory}
                  onSelectCategory={handleSelectCategoryFromSummary}
                  onInspectCategory={handleInspectCategory}
                  onClearCategory={handleClearCategory}
                  onGoToFps={() => setActiveTab('fps')}
                />
              </div>
            )}
          </div>
        ) : (
          <FpsSimulatorView
            language={appSettings.language}
            build={build}
            settings={fpsSettings}
            onChangeSettings={handlePatchFps}
            onBackToConfigurator={() => setActiveTab('configurator')}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={appSettings}
        onChange={handlePatchSettings}
        onReset={handleResetSettings}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};

export default App;
