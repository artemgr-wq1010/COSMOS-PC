import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Filter,
  Search,
  ShieldCheck,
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
import { CATEGORIES } from './categoryMeta';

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
        if (activeCategory === 'case' && (item as CaseComponent).sizeClass !== seriesFilter) {
          return false;
        }
      }

      if (q) {
        const hay = `${item.name} ${item.brand} ${
          'series' in item ? item.series : ''
        } ${'socket' in item ? item.socket : ''} ${
          'chipset' in item ? item.chipset : ''
        }`.toLowerCase();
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
          `${cpu.cores}C / ${cpu.threads}T`,
          `${cpu.boostClockGhz.toFixed(1)} ${c.ghz}`,
          `L3 ${cpu.l3CacheMb} ${c.mb}`,
          `${cpu.tdpW} ${c.w}`,
        ];
      }
      case 'gpu': {
        const g = item as GpuComponent;
        const fanLabel = language === 'en' ? (g.fans === 1 ? 'fan' : 'fans') : c.fansShort;
        return [
          `${g.vramGb} ${c.gb} ${g.vramType}`,
          `${g.lengthMm} ${c.mm}`,
          `${g.fans} ${fanLabel}`,
          `${g.tdpW} ${c.w}`,
          g.supportsHardwareRT ? 'RT' : c.noRt,
        ];
      }
      case 'motherboard': {
        const m = item as MotherboardComponent;
        return [m.socket, m.chipset, m.memoryType, m.formFactor, `PCIe ${m.pcieVersion}`];
      }
      case 'ram': {
        const r = item as RamComponent;
        return [
          `${r.capacityGb} ${c.gb} (${r.sticks}x${r.capacityGb / r.sticks})`,
          r.memoryType,
          `${r.speedMhz} ${c.mhz}`,
          `CL${r.cl}`,
          r.hasRgb ? 'RGB' : c.noRgb,
        ];
      }
      case 'cooler': {
        const cl = item as CoolerComponent;
        return [
          cl.radiatorMm
            ? `${c.aioSpec} ${cl.radiatorMm} ${c.mm}`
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
          return [
            cap,
            s.interfaceType,
            `${s.rpm ?? 7200} RPM`,
            `${s.cacheMb ?? 256} ${c.mb} ${c.cache}`,
            '3.5"',
          ];
        }
        return [cap, s.interfaceType, `${s.readMBs} ${c.mbs}`, s.formFactor];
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
          `${c.gpuUpTo} ${cs.maxGpuLengthMm} ${c.mm}`,
          `${c.aioUpTo} ${cs.maxRadiatorMm} ${c.mm}`,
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
      {/* Category Selector Grid */}
      <div className="grid grid-cols-4 gap-1 border-b border-[#262626] bg-black p-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                active ? 'cosmos-btn-active' : 'cosmos-btn text-[#a3a3a3]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{t.categories[cat.id].shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Compatibility Toggle */}
      <div className="space-y-2.5 border-b border-[#262626] p-3">
        <div className="flex items-center gap-2">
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
              className="w-full border border-[#262626] bg-[#0a0a0a] py-1.5 pl-8 pr-7 text-xs text-white placeholder-[#525252] outline-none transition-colors focus:border-white/60"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#737373] hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCompatFilter((v) => !v)}
            className={`flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium ${
              compatFilter ? 'cosmos-btn-active' : 'cosmos-btn'
            }`}
            title={t.catalog.compatTooltip}
          >
            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{t.catalog.compatFilter}</span>
          </button>
        </div>

        {/* Brand Filter Pills */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 flex items-center text-[10px] uppercase tracking-wider text-[#525252]">
            <Filter className="mr-1 h-3 w-3" strokeWidth={1.6} />
            {t.catalog.brand}
          </span>
          <button
            type="button"
            onClick={() => {
              setBrandFilter('ALL');
              setSeriesFilter('ALL');
            }}
            className={`px-2 py-0.5 text-[11px] ${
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
              className={`px-2 py-0.5 text-[11px] ${
                brandFilter === b
                  ? 'bg-white font-medium text-black'
                  : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
              }`}
            >
              {b}
            </button>
          ))}
        </div>

        {/* Socket Filter */}
        {availableSockets.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[10px] uppercase tracking-wider text-[#525252]">
              {t.catalog.socket}
            </span>
            <button
              type="button"
              onClick={() => setSocketFilter('ALL')}
              className={`px-2 py-0.5 font-mono text-[10px] ${
                socketFilter === 'ALL'
                  ? 'bg-white font-medium text-black'
                  : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
              }`}
            >
              {t.catalog.all}
            </button>
            {availableSockets.map((sock) => (
              <button
                key={sock}
                type="button"
                onClick={() => setSocketFilter(sock)}
                className={`px-2 py-0.5 font-mono text-[10px] ${
                  socketFilter === sock
                    ? 'bg-white font-medium text-black'
                    : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
                }`}
              >
                {sock}
              </button>
            ))}
          </div>
        )}

        {/* Series Filter */}
        {availableSeries.length > 0 && (
          <div className="flex flex-wrap items-center gap-1">
            <span className="mr-1 text-[10px] uppercase tracking-wider text-[#525252]">
              {t.catalog.series}
            </span>
            <button
              type="button"
              onClick={() => setSeriesFilter('ALL')}
              className={`px-2 py-0.5 text-[10px] ${
                seriesFilter === 'ALL'
                  ? 'bg-white font-medium text-black'
                  : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
              }`}
            >
              {t.catalog.all}
            </button>
            {availableSeries.map((ser) => (
              <button
                key={ser}
                type="button"
                onClick={() => setSeriesFilter(ser)}
                className={`px-2 py-0.5 text-[10px] ${
                  seriesFilter === ser
                    ? 'bg-white font-medium text-black'
                    : 'border border-[#262626] bg-[#0a0a0a] text-[#a3a3a3] hover:border-[#404040] hover:text-white'
                }`}
              >
                {formatSeriesChip(ser)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between border-b border-[#1a1a1a] bg-[#080808] px-3 py-1.5 text-[11px] text-[#737373]">
        <span>{t.categories[activeCategory].label}</span>
        <span className="font-mono">
          {t.catalog.found} <strong className="text-white">{filteredItems.length}</strong>{' '}
          {t.catalog.of} {rawList.length}
        </span>
      </div>

      {/* Component Cards List */}
      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {filteredItems.length === 0 ? (
          <div className="border border-[#262626] bg-[#0a0a0a] p-5 text-center">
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
                className={`group border p-2.5 transition-colors ${
                  isSelected
                    ? 'border-white bg-[#131313]'
                    : 'border-[#242424] bg-[#0a0a0a] hover:border-[#404040] hover:bg-[#111111]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onPickComponent(activeCategory, item)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-medium text-white">
                        {item.name}
                      </span>
                      {activeCategory === 'cpu' && (item as CpuComponent).isX3D && (
                        <span className="shrink-0 border border-white/40 px-1 font-mono text-[9px] text-white">
                          3D V-CACHE
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {specs.map((spec, idx) => (
                        <span
                          key={idx}
                          className="border border-[#242424] bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#a3a3a3]"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>

                    {!compatible && (
                      <div className="mt-1.5 text-[10px] text-[#a3a3a3] underline decoration-[#525252] underline-offset-2">
                        {t.catalog.incompatible}
                      </div>
                    )}
                  </button>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPickComponent(activeCategory, item)}
                      className={`flex h-7 items-center gap-1 px-2.5 text-[11px] font-medium ${
                        isSelected ? 'cosmos-btn-active' : 'cosmos-btn'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-3 w-3" strokeWidth={2} />
                          <span>{t.catalog.selected}</span>
                        </>
                      ) : (
                        <span>{t.catalog.select}</span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onInspectComponent(activeCategory, item)}
                      className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] text-[#737373] transition-colors hover:text-white"
                      title={t.catalog.inspect3dTooltip}
                    >
                      <Eye className="h-3 w-3" strokeWidth={1.6} />
                      <span>{t.catalog.in3d}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
