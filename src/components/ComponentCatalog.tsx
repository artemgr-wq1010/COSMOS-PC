import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  Eye,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CASES,
  COOLERS,
  CPUS,
  GPUS,
  MOTHERBOARDS,
  PSUS,
  RAM_KITS,
  STORAGES,
} from '../data';
import { isItemCompatibleWithBuild } from '../engines/compatibility';
import { TRANSLATIONS } from '../i18n/translations';
import {
  CaseComponent,
  ComponentCategory,
  CoolerComponent,
  CpuComponent,
  GpuComponent,
  MotherboardComponent,
  PcBuild,
  PsuComponent,
  RamComponent,
  StorageComponent,
} from '../types/hardware';
import { AppLanguage } from '../types/settings';
import { CATEGORIES, getSelectedName } from './categoryMeta';

type AnyHardware =
  | CpuComponent
  | GpuComponent
  | MotherboardComponent
  | RamComponent
  | CoolerComponent
  | StorageComponent
  | PsuComponent
  | CaseComponent;

interface ComponentCatalogProps {
  language: AppLanguage;
  build: PcBuild;
  activeCategory: ComponentCategory;
  onSelectCategory: (cat: ComponentCategory) => void;
  onPickComponent: (cat: ComponentCategory, item: AnyHardware) => void;
  onInspectComponent: (cat: ComponentCategory, item: AnyHardware) => void;
}

export const ComponentCatalog: React.FC<ComponentCatalogProps> = ({
  language,
  build,
  activeCategory,
  onSelectCategory,
  onPickComponent,
  onInspectComponent,
}) => {
  const t = TRANSLATIONS[language];
  const [compatFilter, setCompatFilter] = useState(true);
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [seriesFilter, setSeriesFilter] = useState<string>('ALL');
  const [socketFilter, setSocketFilter] = useState<string>('ALL');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setSearch('');
    setBrandFilter('ALL');
    setSeriesFilter('ALL');
    setSocketFilter('ALL');
  }, [activeCategory]);

  const rawList: AnyHardware[] = useMemo(() => {
    switch (activeCategory) {
      case 'cpu':
        return CPUS;
      case 'gpu':
        return GPUS;
      case 'motherboard':
        return MOTHERBOARDS;
      case 'ram':
        return RAM_KITS;
      case 'cooler':
        return COOLERS;
      case 'storage':
        return STORAGES;
      case 'psu':
        return PSUS;
      case 'case':
        return CASES;
    }
  }, [activeCategory]);

  const selectedId = useMemo(() => {
    switch (activeCategory) {
      case 'cpu':
        return build.cpu?.id ?? null;
      case 'gpu':
        return build.gpu?.id ?? null;
      case 'motherboard':
        return build.motherboard?.id ?? null;
      case 'ram':
        return build.ram?.id ?? null;
      case 'cooler':
        return build.cooler?.id ?? null;
      case 'storage':
        return build.storage?.id ?? null;
      case 'psu':
        return build.psu?.id ?? null;
      case 'case':
        return build.pcCase?.id ?? null;
    }
  }, [activeCategory, build]);

  const availableBrands = useMemo(() => {
    return Array.from(new Set(rawList.map((item) => item.brand)));
  }, [rawList]);

  const availableSeries = useMemo(() => {
    const filteredByBrand =
      brandFilter === 'ALL' ? rawList : rawList.filter((i) => i.brand === brandFilter);
    if (activeCategory === 'gpu') {
      return Array.from(new Set((filteredByBrand as GpuComponent[]).map((g) => g.series)));
    }
    if (activeCategory === 'cpu') {
      return Array.from(new Set((filteredByBrand as CpuComponent[]).map((c) => c.series)));
    }
    if (activeCategory === 'motherboard') {
      return Array.from(new Set((filteredByBrand as MotherboardComponent[]).map((m) => m.chipset)));
    }
    if (activeCategory === 'ram') {
      return Array.from(new Set((filteredByBrand as RamComponent[]).map((r) => r.memoryType)));
    }
    if (activeCategory === 'cooler') {
      return ['air', 'aio-240', 'aio-360', 'aio-420'];
    }
    if (activeCategory === 'storage') {
      return Array.from(
        new Set((filteredByBrand as StorageComponent[]).map((s) => s.interfaceType))
      );
    }
    if (activeCategory === 'psu') {
      return ['450-650W', '750W', '850W', '1000W+'];
    }
    if (activeCategory === 'case') {
      return Array.from(new Set((filteredByBrand as CaseComponent[]).map((c) => c.sizeClass)));
    }
    return [];
  }, [activeCategory, rawList, brandFilter]);

  const formatSeriesChip = (ser: string) => {
    if (activeCategory !== 'cooler') return ser;
    if (ser === 'air') return t.catalog.towerFilter;
    if (ser === 'aio-240') return t.catalog.aio240Filter;
    if (ser === 'aio-360') return t.catalog.aio360Filter;
    if (ser === 'aio-420') return t.catalog.aio420Filter;
    return ser;
  };

  const availableSockets = useMemo(() => {
    if (activeCategory === 'cpu') {
      return Array.from(new Set(CPUS.map((c) => c.socket)));
    }
    if (activeCategory === 'motherboard') {
      return Array.from(new Set(MOTHERBOARDS.map((m) => m.socket)));
    }
    return [];
  }, [activeCategory]);

  const activeFilterCount =
    (brandFilter !== 'ALL' ? 1 : 0) +
    (seriesFilter !== 'ALL' ? 1 : 0) +
    (socketFilter !== 'ALL' ? 1 : 0);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return rawList.filter((item) => {
      if (brandFilter !== 'ALL' && item.brand !== brandFilter) return false;

      if (socketFilter !== 'ALL') {
        if (activeCategory === 'cpu' && (item as CpuComponent).socket !== socketFilter) {
          return false;
        }
        if (
          activeCategory === 'motherboard' &&
          (item as MotherboardComponent).socket !== socketFilter
        ) {
          return false;
        }
      }

      if (seriesFilter !== 'ALL') {
        if (activeCategory === 'gpu' && (item as GpuComponent).series !== seriesFilter) {
          return false;
        }
        if (activeCategory === 'cpu' && (item as CpuComponent).series !== seriesFilter) {
          return false;
        }
        if (
          activeCategory === 'motherboard' &&
          (item as MotherboardComponent).chipset !== seriesFilter
        ) {
          return false;
        }
        if (activeCategory === 'ram' && (item as RamComponent).memoryType !== seriesFilter) {
          return false;
        }
        if (activeCategory === 'cooler') {
          const c = item as CoolerComponent;
          if (seriesFilter === 'air' && !c.type.startsWith('air')) return false;
          if (seriesFilter === 'aio-240' && c.type !== 'aio-240') return false;
          if (seriesFilter === 'aio-360' && c.type !== 'aio-360') return false;
          if (seriesFilter === 'aio-420' && c.type !== 'aio-420') return false;
        }
        if (
          activeCategory === 'storage' &&
          (item as StorageComponent).interfaceType !== seriesFilter
        ) {
          return false;
        }
        if (activeCategory === 'psu') {
          const w = (item as PsuComponent).wattage;
          if (seriesFilter === '450-650W' && w > 650) return false;
          if (seriesFilter === '750W' && w !== 750) return false;
          if (seriesFilter === '850W' && w !== 850) return false;
          if (seriesFilter === '1000W+' && w < 1000) return false;
        }
        if (activeCategory === 'case' && (item as CaseComponent).sizeClass !== seriesFilter) {
          return false;
        }
      }

      if (q) {
        const hay = `${item.name} ${item.brand} ${
          'series' in item ? item.series : ''
        } ${'socket' in item ? item.socket : ''} ${
          'chipset' in item ? item.chipset : ''
        } ${'wattage' in item ? `${item.wattage}w` : ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (compatFilter && !isItemCompatibleWithBuild(activeCategory, item, build)) {
        return false;
      }

      return true;
    });
  }, [
    rawList,
    brandFilter,
    seriesFilter,
    socketFilter,
    search,
    compatFilter,
    activeCategory,
    build,
  ]);

  const renderSpecs = (item: AnyHardware): string[] => {
    const c = t.catalog;
    switch (activeCategory) {
      case 'cpu': {
        const cpu = item as CpuComponent;
        return [
          cpu.socket,
          `${cpu.cores}C/${cpu.threads}T`,
          `${cpu.boostClockGhz.toFixed(1)} ${c.ghz}`,
          `${cpu.tdpW} ${c.w}`,
        ];
      }
      case 'gpu': {
        const g = item as GpuComponent;
        const fanLabel = language === 'en' ? (g.fans === 1 ? 'fan' : 'fans') : c.fansShort;
        return [
          `${g.vramGb} ${c.gb} ${g.vramType}`,
          `${g.fans} ${fanLabel}`,
          `${g.lengthMm} ${c.mm}`,
          `${g.tdpW} ${c.w}`,
        ];
      }
      case 'motherboard': {
        const m = item as MotherboardComponent;
        return [m.socket, m.chipset, m.memoryType, m.formFactor];
      }
      case 'ram': {
        const r = item as RamComponent;
        return [
          `${r.capacityGb} ${c.gb} (${r.sticks}x${r.capacityGb / r.sticks})`,
          r.memoryType,
          `${r.speedMhz} ${c.mhz}`,
          `CL${r.cl}`,
        ];
      }
      case 'cooler': {
        const cl = item as CoolerComponent;
        return [
          cl.radiatorMm
            ? `${c.aioSpec} ${cl.radiatorMm}`
            : `${c.towerSpec} ${cl.heightMm} ${c.mm}`,
          `${c.upTo} ${cl.tdpRatingW} ${c.w}`,
          cl.hasLcdScreen ? c.lcdScreen : cl.colorScheme === 'noctua' ? 'Noctua' : c.quiet,
        ];
      }
      case 'storage': {
        const s = item as StorageComponent;
        const cap =
          s.capacityGb >= 1000 ? `${s.capacityGb / 1000} ${c.tb}` : `${s.capacityGb} ${c.gb}`;
        if (s.formFactor === '3.5-inch') {
          return [cap, 'HDD 3.5"', `${s.rpm ?? 7200} RPM`];
        }
        return [cap, s.interfaceType, `${s.readMBs} ${c.mbs}`];
      }
      case 'psu': {
        const p = item as PsuComponent;
        return [
          `${p.wattage} ${c.w}`,
          p.efficiency,
          p.modular === 'Full-Modular'
            ? c.modularFull
            : p.modular === 'Semi-Modular'
              ? c.modularSemi
              : c.modularNon,
          p.has12VHPWR ? '12VHPWR' : '8-pin',
        ];
      }
      case 'case': {
        const cs = item as CaseComponent;
        return [
          cs.sizeClass,
          `${c.gpuUpTo} ${cs.maxGpuLengthMm}`,
          `${c.aioUpTo} ${cs.maxRadiatorMm}`,
          cs.hasTouchScreen
            ? c.screen4k
            : cs.designStyle === 'wood-north'
              ? c.woodStyle
              : cs.designStyle === 'aquarium'
                ? c.aquariumStyle
                : c.meshStyle,
        ];
      }
    }
  };

  return (
    <aside className="flex h-full w-full flex-col border-b border-[#262626] bg-[#050505] lg:border-b-0 lg:border-r">
      {/* Compact 4x2 Category Grid with Installed Indicator Dots */}
      <div className="grid grid-cols-4 gap-1 border-b border-[#262626] bg-black p-1.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          const installed = Boolean(getSelectedName(build, cat.id, language));
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors ${
                active ? 'cosmos-btn-active' : 'cosmos-btn text-[#a3a3a3]'
              }`}
            >
              {installed && !active && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-white/75" />
              )}
              <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.categories[cat.id].shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Search + Compatibility + Collapsible Filters Bar */}
      <div className="space-y-2 border-b border-[#262626] p-2.5">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373]"
              strokeWidth={1.6}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.catalog.searchPlaceholder}
              className="w-full border border-[#262626] bg-[#0a0a0a] py-1.5 pl-8 pr-6 text-xs text-white placeholder-[#525252] outline-none transition-colors focus:border-white/60"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white"
              >
                <X className="h-3 w-3" strokeWidth={1.7} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCompatFilter((v) => !v)}
            className={`flex h-[30px] shrink-0 items-center justify-center px-2 text-[11px] font-medium ${
              compatFilter ? 'cosmos-btn-active' : 'cosmos-btn text-[#a3a3a3]'
            }`}
            title={t.catalog.compatTooltip}
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.7} />
          </button>

          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className={`flex h-[30px] shrink-0 items-center gap-1 px-2 text-[11px] font-medium ${
              filtersOpen || activeFilterCount > 0
                ? 'border border-white/60 bg-[#141414] text-white'
                : 'cosmos-btn text-[#a3a3a3]'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" strokeWidth={1.7} />
            <span>{t.catalog.filtersBtn}</span>
            {activeFilterCount > 0 && (
              <span className="ml-0.5 bg-white px-1 font-mono text-[9px] font-bold text-black">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              className={`h-3 w-3 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
              strokeWidth={1.7}
            />
          </button>
        </div>

        {/* Single-Row Horizontally Scrollable Brand Bar (zero vertical clutter!) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => {
              setBrandFilter('ALL');
              setSeriesFilter('ALL');
            }}
            className={`shrink-0 px-2 py-0.5 text-[11px] ${
              brandFilter === 'ALL'
                ? 'bg-white font-medium text-black'
                : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
            }`}
          >
            {t.catalog.all}
          </button>
          {availableBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => {
                setBrandFilter(b);
                setSeriesFilter('ALL');
              }}
              className={`shrink-0 px-2 py-0.5 text-[11px] ${
                brandFilter === b
                  ? 'bg-white font-medium text-black'
                  : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        {/* Collapsible Secondary Filters (Socket + Series / Wattage / Size) */}
        {filtersOpen && (
          <div className="space-y-2 border-t border-[#1e1e1e] pt-2">
            {availableSockets.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[10px] uppercase tracking-wider text-[#525252]">
                  {t.catalog.socket}
                </span>
                <button
                  type="button"
                  onClick={() => setSocketFilter('ALL')}
                  className={`px-1.5 py-0.5 font-mono text-[10px] ${
                    socketFilter === 'ALL'
                      ? 'bg-white font-medium text-black'
                      : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:text-white'
                  }`}
                >
                  {t.catalog.all}
                </button>
                {availableSockets.map((sock) => (
                  <button
                    key={sock}
                    type="button"
                    onClick={() => setSocketFilter(sock)}
                    className={`px-1.5 py-0.5 font-mono text-[10px] ${
                      socketFilter === sock
                        ? 'bg-white font-medium text-black'
                        : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:text-white'
                    }`}
                  >
                    {sock}
                  </button>
                ))}
              </div>
            )}

            {availableSeries.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 text-[10px] uppercase tracking-wider text-[#525252]">
                  {t.catalog.series}
                </span>
                <button
                  type="button"
                  onClick={() => setSeriesFilter('ALL')}
                  className={`px-1.5 py-0.5 text-[10px] ${
                    seriesFilter === 'ALL'
                      ? 'bg-white font-medium text-black'
                      : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:text-white'
                  }`}
                >
                  {t.catalog.all}
                </button>
                {availableSeries.map((ser) => (
                  <button
                    key={ser}
                    type="button"
                    onClick={() => setSeriesFilter(ser)}
                    className={`px-1.5 py-0.5 text-[10px] ${
                      seriesFilter === ser
                        ? 'bg-white font-medium text-black'
                        : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:text-white'
                    }`}
                  >
                    {formatSeriesChip(ser)}
                  </button>
                ))}
              </div>
            )}

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setBrandFilter('ALL');
                  setSeriesFilter('ALL');
                  setSocketFilter('ALL');
                }}
                className="text-[10px] text-[#8a8a8a] underline underline-offset-2 hover:text-white"
              >
                {t.catalog.resetFilters}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between border-b border-[#1a1a1a] bg-[#080808] px-3 py-1 text-[10px] text-[#737373]">
        <span className="uppercase tracking-wider">{t.categories[activeCategory].label}</span>
        <span className="font-mono">
          <strong className="text-white">{filteredItems.length}</strong> / {rawList.length}
        </span>
      </div>

      {/* Spacious, High-Readability Component Cards List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2">
        {filteredItems.length === 0 ? (
          <div className="border border-[#262626] bg-[#0a0a0a] p-4 text-center">
            <p className="text-xs font-medium text-white">{t.catalog.emptyTitle}</p>
            <p className="mt-1 text-[11px] text-[#737373]">{t.catalog.emptyDesc}</p>
            {compatFilter && (
              <button
                type="button"
                onClick={() => setCompatFilter(false)}
                className="cosmos-btn mt-3 px-3 py-1.5 text-[11px]"
              >
                {t.catalog.showAll}
              </button>
            )}
          </div>
        ) : (
          filteredItems.map((item) => {
            const isSelected = selectedId === item.id;
            const compatible =
              compatFilter || isItemCompatibleWithBuild(activeCategory, item, build);
            const specs = renderSpecs(item);

            return (
              <div
                key={item.id}
                className={`group flex items-center gap-2 border px-2.5 py-2 transition-colors ${
                  isSelected
                    ? 'border-white bg-[#131313]'
                    : 'border-[#202020] bg-[#0a0a0a] hover:border-[#3c3c3c] hover:bg-[#101010]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPickComponent(activeCategory, item)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-white" strokeWidth={2.2} />}
                    <span className="truncate text-xs font-medium text-white">{item.name}</span>
                    {activeCategory === 'cpu' && (item as CpuComponent).isX3D && (
                      <span className="shrink-0 border border-white/40 px-1 font-mono text-[9px] text-white">
                        X3D
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap gap-1">
                    {specs.map((spec, idx) => (
                      <span
                        key={idx}
                        className="border border-[#222222] bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#9a9a9a]"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>

                  {!compatible && (
                    <div className="mt-1 text-[10px] text-[#a3a3a3] underline decoration-[#525252] underline-offset-2">
                      {t.catalog.incompatible}
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onInspectComponent(activeCategory, item)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center border border-[#262626] bg-black text-[#8a8a8a] transition-colors hover:border-white/60 hover:text-white"
                  title={t.catalog.inspect3dTooltip}
                >
                  <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
