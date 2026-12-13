import { ComponentCategory, RgbMode } from '../types/hardware';
import { AppLanguage, GraphicsQuality, StudioLightTone } from '../types/settings';

export interface Translations {
  brandSubtitle: string;
  tabs: {
    configurator: string;
    fps: string;
  };
  header: {
    parts: string;
    load: string;
    wattUnit: string;
    presets: string;
    readyConfigs: string;
    copyBuild: string;
    copied: string;
    reset: string;
    settings: string;
    telegram: string;
    telegramTooltip: string;
    donate: string;
    donateTooltip: string;
  };
  categories: Record<ComponentCategory, { label: string; shortLabel: string }>;
  viewport: {
    fullPc: string;
    inspectPart: string;
    inspecting: string;
    notSelected: string;
    putGlassOn: string;
    removeGlass: string;
    exploded: string;
    fans: string;
    resetCamera: string;
    lighting: string;
    orbitHint: string;
    toggleCatalog: string;
    toggleSummary: string;
    focus3d: string;
    exitFocus3d: string;
    rgbModes: Record<RgbMode, string>;
  };
  catalog: {
    searchPlaceholder: string;
    compatFilter: string;
    compatTooltip: string;
    filtersBtn: string;
    resetFilters: string;
    brand: string;
    socket: string;
    series: string;
    all: string;
    found: string;
    of: string;
    emptyTitle: string;
    emptyDesc: string;
    showAll: string;
    incompatible: string;
    selected: string;
    select: string;
    in3d: string;
    inspect3dTooltip: string;
    towerFilter: string;
    aio240Filter: string;
    aio360Filter: string;
    aio420Filter: string;
    gb: string;
    tb: string;
    mb: string;
    mhz: string;
    ghz: string;
    mm: string;
    w: string;
    mbs: string;
    fansShort: string;
    noRt: string;
    noRgb: string;
    cache: string;
    towerSpec: string;
    aioSpec: string;
    upTo: string;
    lcdScreen: string;
    quiet: string;
    modularFull: string;
    modularSemi: string;
    modularNon: string;
    gpuUpTo: string;
    aioUpTo: string;
    screen4k: string;
    woodStyle: string;
    aquariumStyle: string;
    meshStyle: string;
  };
  summary: {
    title: string;
    errorsFound: (n: number) => string;
    compatibleWithWarnings: (n: number) => string;
    allCompatible: string;
    powerDraw: string;
    recommendedPsu: string;
    headroom: (pct: number) => string;
    overload: string;
    cpuGpuBalance: string;
    systemParts: string;
    notSelected: string;
    inspectPartTooltip: (name: string) => string;
    removePartTooltip: string;
    diagnostics: string;
    goToFps: string;
    bottleneckBalanced: string;
    bottleneckIncomplete: string;
    bottleneckIncompleteDetail: string;
    bottleneckCpu: (pct: number) => string;
    bottleneckGpu: (pct: number) => string;
  };
  fps: {
    needCpuGpuTitle: string;
    needCpuGpuDesc: string;
    backToConfig: string;
    processor: string;
    graphicsCard: string;
    ramMemory: string;
    ramDefault: string;
    ramRecommended: string;
    singleChannel: string;
    dualChannel: string;
    hwRt: string;
    noHwRt: string;
    avg13Games: string;
    cpuBoundCount: string;
    vramDeficitCount: string;
    graphicsParams: string;
    noRtBanner: (gpuName: string) => string;
    resolution: string;
    qualityPreset: string;
    presets: { low: string; medium: string; high: string; ultra: string };
    rayTracing: string;
    off: string;
    upscaler: string;
    native: string;
    upscalerQualities: { quality: string; balanced: string; performance: string };
    frameGen: string;
    unsupportedGpuTooltip: string;
    dlssTooltip: string;
    fgTooltip: string;
    ratings: {
      unplayable: string;
      playable: string;
      smooth: string;
      'high-refresh': string;
      esports: string;
    };
    bottlenecks: {
      Balanced: string;
      VRAM: string;
      RAM: string;
      CPU: string;
      GPU: string;
    };
    overLimit: (gb: number) => string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageLabel: string;
    graphicsLabel: string;
    graphicsDesc: string;
    qualityTiers: Record<GraphicsQuality, { title: string; badge: string; desc: string }>;
    lightingToneLabel: string;
    lightingTones: Record<StudioLightTone, string>;
    effectsLabel: string;
    aoTitle: string;
    aoDesc: string;
    bloomTitle: string;
    bloomDesc: string;
    starfieldTitle: string;
    starfieldDesc: string;
    autoRotateTitle: string;
    autoRotateDesc: string;
    fpsMonitorTitle: string;
    fpsMonitorDesc: string;
    tempUnitLabel: string;
    celsius: string;
    fahrenheit: string;
    resetDefaults: string;
    done: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  ru: {
    brandSubtitle: '3D Конфигуратор',
    tabs: {
      configurator: 'Конфигуратор',
      fps: 'Тест FPS',
    },
    header: {
      parts: 'Детали:',
      load: 'Нагрузка:',
      wattUnit: 'Вт',
      presets: 'Пресеты',
      readyConfigs: 'Готовые конфигурации',
      copyBuild: 'Скопировать сборку',
      copied: 'Скопировано',
      reset: 'Сбросить',
      settings: 'Настройки',
      telegram: 'Telegram',
      telegramTooltip: 'Telegram-канал COSMOS PC',
      donate: 'Поддержать',
      donateTooltip: 'Поддержать проект на DonationAlerts',
    },
    categories: {
      cpu: { label: 'Процессор', shortLabel: 'CPU' },
      gpu: { label: 'Видеокарта', shortLabel: 'GPU' },
      motherboard: { label: 'Материнская плата', shortLabel: 'Плата' },
      ram: { label: 'Оперативная память', shortLabel: 'ОЗУ' },
      cooler: { label: 'Охлаждение', shortLabel: 'Кулер' },
      storage: { label: 'Накопители SSD / HDD', shortLabel: 'Диски' },
      psu: { label: 'Блок питания', shortLabel: 'БП' },
      case: { label: 'Корпус', shortLabel: 'Корпус' },
    },
    viewport: {
      fullPc: 'Весь ПК',
      inspectPart: 'Осмотр детали',
      inspecting: 'Осмотр:',
      notSelected: 'Деталь не выбрана',
      putGlassOn: 'Надеть стекло',
      removeGlass: 'Снять стекло',
      exploded: 'Разбор',
      fans: 'Вентиляторы',
      resetCamera: 'Ракурс',
      lighting: 'Подсветка',
      orbitHint: '360° ВРАЩЕНИЕ · КОЛЕСО — ЗУМ',
      toggleCatalog: 'Каталог',
      toggleSummary: 'Сводка',
      focus3d: 'На весь экран',
      exitFocus3d: 'Показать панели',
      rgbModes: {
        off: 'Выкл',
        white: 'Белая',
        ice: 'Холодная',
        amber: 'Янтарь',
        cosmic: 'Космос',
        spectrum: 'Спектр',
      },
    },
    catalog: {
      searchPlaceholder: 'Поиск модели...',
      compatFilter: 'Совместимость',
      compatTooltip: 'Показывать только совместимые с текущей сборкой комплектующие',
      filtersBtn: 'Фильтры',
      resetFilters: 'Сбросить',
      brand: 'Бренд:',
      socket: 'Сокет:',
      series: 'Линейка:',
      all: 'Все',
      found: 'Найдено:',
      of: 'из',
      emptyTitle: 'Подходящих моделей не найдено',
      emptyDesc: 'Попробуйте изменить фильтры или отключить «Фильтр совместимости».',
      showAll: 'Показать все модели',
      incompatible: 'Несовместимо с текущей конфигурацией',
      selected: 'Выбрано',
      select: 'Выбрать',
      in3d: 'В 3D',
      inspect3dTooltip: 'Установить и рассмотреть деталь в 3D',
      towerFilter: 'Башня',
      aio240Filter: 'СЖО 240',
      aio360Filter: 'СЖО 360',
      aio420Filter: 'СЖО 420',
      gb: 'ГБ',
      tb: 'ТБ',
      mb: 'МБ',
      mhz: 'МГц',
      ghz: 'ГГц',
      mm: 'мм',
      w: 'Вт',
      mbs: 'МБ/с',
      fansShort: 'вент.',
      noRt: 'Без RT',
      noRgb: 'Без RGB',
      cache: 'кэш',
      towerSpec: 'Башня',
      aioSpec: 'СЖО',
      upTo: 'До',
      lcdScreen: 'LCD экран',
      quiet: 'Тихий',
      modularFull: 'Модульный',
      modularSemi: 'Полумод.',
      modularNon: 'Базовый',
      gpuUpTo: 'GPU до',
      aioUpTo: 'СЖО до',
      screen4k: '4K Экран',
      woodStyle: 'Дерево',
      aquariumStyle: 'Аквариум',
      meshStyle: 'Сетка',
    },
    summary: {
      title: 'Сводка сборки',
      errorsFound: (n) => `Найдено ошибок: ${n}`,
      compatibleWithWarnings: (n) => `Совместимо (замечаний: ${n})`,
      allCompatible: 'Все детали совместимы',
      powerDraw: 'Энергопотребление',
      recommendedPsu: 'Рекомендуемый БП: от',
      headroom: (pct) => `Запас ${pct}%`,
      overload: 'Перегрузка',
      cpuGpuBalance: 'Баланс CPU + GPU',
      systemParts: 'Состав системы',
      notSelected: 'Не выбрано',
      inspectPartTooltip: (name) => `Осмотреть ${name.toLowerCase()} в 3D`,
      removePartTooltip: 'Убрать деталь',
      diagnostics: 'Диагностика совместимости',
      goToFps: 'Перейти к тесту FPS',
      bottleneckBalanced: 'Сбалансированная связка',
      bottleneckIncomplete: 'Недостаточно данных',
      bottleneckIncompleteDetail: 'Выберите процессор и видеокарту для расчёта баланса системы.',
      bottleneckCpu: (pct) => `Упор в процессор (~${pct}%)`,
      bottleneckGpu: (pct) => `Упор в видеокарту (~${pct}%)`,
    },
    fps: {
      needCpuGpuTitle: 'Для симуляции FPS выберите процессор и видеокарту',
      needCpuGpuDesc:
        'Математическая модель рассчитывает упор в GPU, CPU (включая 3D V-Cache), объём видеопамяти и ОЗУ в 13 современных играх.',
      backToConfig: 'Вернуться в конфигуратор',
      processor: 'Процессор',
      graphicsCard: 'Видеокарта',
      ramMemory: 'Память ОЗУ',
      ramDefault: 'Базовая 16 ГБ (не выбрана)',
      ramRecommended: 'Рекомендуется 32 ГБ для AAA',
      singleChannel: 'Одноканал',
      dualChannel: 'Двухканал',
      hwRt: 'Аппаратный RT',
      noHwRt: 'Без аппаратного RT',
      avg13Games: 'Средний по 13 играм',
      cpuBoundCount: 'Упор в CPU:',
      vramDeficitCount: 'Дефицит VRAM:',
      graphicsParams: 'Параметры тестирования графики',
      noRtBanner: (gpuName) =>
        `${gpuName} не поддерживает аппаратный Ray Tracing / Path Tracing`,
      resolution: 'Разрешение',
      qualityPreset: 'Пресет графики',
      presets: { low: 'Низкие', medium: 'Средние', high: 'Высокие', ultra: 'Ультра' },
      rayTracing: 'Трассировка лучей',
      off: 'Выкл',
      upscaler: 'Апскейлер',
      native: 'Натив',
      upscalerQualities: { quality: 'Качество', balanced: 'Баланс', performance: 'Произв.' },
      frameGen: 'Frame Generation',
      unsupportedGpuTooltip: 'Не поддерживается текущей видеокартой',
      dlssTooltip: 'Требуется совместимая видеокарта (для DLSS — NVIDIA RTX)',
      fgTooltip: 'Не поддерживается этой серией GPU (DLSS FG: RTX 40/50, MFG: RTX 50)',
      ratings: {
        unplayable: 'Низкий FPS',
        playable: 'Играбельно',
        smooth: 'Плавно 60+',
        'high-refresh': '120+ Гц',
        esports: '200+ Гц',
      },
      bottlenecks: {
        Balanced: 'Баланс',
        VRAM: 'Дефицит VRAM',
        RAM: 'Дефицит ОЗУ',
        CPU: 'Упор в CPU',
        GPU: 'Упор в GPU',
      },
      overLimit: (gb) => `+${gb} ГБ сверх лимита`,
    },
    settings: {
      title: 'Настройки',
      subtitle: 'Графика 3D-сцены, язык и параметры отображения',
      languageLabel: 'Язык интерфейса',
      graphicsLabel: 'Качество 3D-графики',
      graphicsDesc: 'По умолчанию активирован максимальный студийный режим рендеринга',
      qualityTiers: {
        ultra: {
          title: 'Ультра (Макс)',
          badge: 'MAX',
          desc: 'Sobel NormalMaps · N8AO · 1K HDRI · 2K тени · 120 SMD · Retina 2x',
        },
        high: {
          title: 'Высокое',
          badge: 'HIGH',
          desc: 'Sobel NormalMaps · Полуразр. N8AO · 512 HDRI · 1K тени · 1.5x',
        },
        standard: {
          title: 'Стандарт',
          badge: 'FAST',
          desc: 'Оптимизировано для ноутбуков и встроенной графики без AO и теней',
        },
      },
      lightingToneLabel: 'Тон студийного освещения',
      lightingTones: {
        neutral: 'Нейтральный',
        cool: 'Холодный космос',
        warm: 'Тёплая студия',
      },
      effectsLabel: 'Эффекты и камера',
      aoTitle: 'Контактное затенение (N8AO)',
      aoDesc: 'Реалистичные мягкие тени в стыках деталей, рёбрах радиаторов и слотах',
      bloomTitle: 'Мягкое свечение RGB (Bloom)',
      bloomDesc: 'Избирательное студийное свечение только от RGB-элементов внутри ПК',
      starfieldTitle: 'Космическое звёздное поле',
      starfieldDesc: 'Спокойный глубокий 3D-фон со звёздами позади корпуса',
      autoRotateTitle: 'Автовращение 3D-сцены',
      autoRotateDesc: 'Плавный витринный поворот камеры вокруг сборки или выбранной детали',
      fpsMonitorTitle: 'Счётчик FPS 3D-сцены',
      fpsMonitorDesc: 'Показывает реальную частоту кадров и активный пресет рендера в углу окна',
      tempUnitLabel: 'Единицы температуры (экраны СЖО и HYTE Y70)',
      celsius: '°C (Цельсий)',
      fahrenheit: '°F (Фаренгейт)',
      resetDefaults: 'Сбросить настройки',
      done: 'Готово',
    },
  },
  en: {
    brandSubtitle: '3D PC Configurator',
    tabs: {
      configurator: 'Configurator',
      fps: 'FPS Simulator',
    },
    header: {
      parts: 'Parts:',
      load: 'Load:',
      wattUnit: 'W',
      presets: 'Presets',
      readyConfigs: 'Ready-Made Builds',
      copyBuild: 'Copy Build',
      copied: 'Copied',
      reset: 'Reset',
      settings: 'Settings',
      telegram: 'Telegram',
      telegramTooltip: 'COSMOS PC Telegram Channel',
      donate: 'Support',
      donateTooltip: 'Support COSMOS PC on DonationAlerts',
    },
    categories: {
      cpu: { label: 'Processor', shortLabel: 'CPU' },
      gpu: { label: 'Graphics Card', shortLabel: 'GPU' },
      motherboard: { label: 'Motherboard', shortLabel: 'Board' },
      ram: { label: 'Memory (RAM)', shortLabel: 'RAM' },
      cooler: { label: 'CPU Cooling', shortLabel: 'Cooler' },
      storage: { label: 'Storage SSD / HDD', shortLabel: 'Drives' },
      psu: { label: 'Power Supply', shortLabel: 'PSU' },
      case: { label: 'PC Case', shortLabel: 'Case' },
    },
    viewport: {
      fullPc: 'Full PC',
      inspectPart: 'Inspect Part',
      inspecting: 'Inspecting:',
      notSelected: 'No component selected',
      putGlassOn: 'Install Glass',
      removeGlass: 'Remove Glass',
      exploded: 'Exploded',
      fans: 'Fans',
      resetCamera: 'Camera',
      lighting: 'Lighting',
      orbitHint: '360° ORBIT · SCROLL TO ZOOM',
      toggleCatalog: 'Catalog',
      toggleSummary: 'Summary',
      focus3d: 'Full 3D',
      exitFocus3d: 'Show Panels',
      rgbModes: {
        off: 'Off',
        white: 'White',
        ice: 'Ice',
        amber: 'Amber',
        cosmic: 'Cosmic',
        spectrum: 'Spectrum',
      },
    },
    catalog: {
      searchPlaceholder: 'Search model...',
      compatFilter: 'Compatible',
      compatTooltip: 'Show only components compatible with your current build',
      filtersBtn: 'Filters',
      resetFilters: 'Reset',
      brand: 'Brand:',
      socket: 'Socket:',
      series: 'Series:',
      all: 'All',
      found: 'Shown:',
      of: 'of',
      emptyTitle: 'No matching components found',
      emptyDesc: 'Try adjusting your filters or disable the Compatibility filter.',
      showAll: 'Show all components',
      incompatible: 'Incompatible with current build',
      selected: 'Selected',
      select: 'Select',
      in3d: 'In 3D',
      inspect3dTooltip: 'Install and inspect this component close-up in 3D',
      towerFilter: 'Air Tower',
      aio240Filter: 'AIO 240',
      aio360Filter: 'AIO 360',
      aio420Filter: 'AIO 420',
      gb: 'GB',
      tb: 'TB',
      mb: 'MB',
      mhz: 'MHz',
      ghz: 'GHz',
      mm: 'mm',
      w: 'W',
      mbs: 'MB/s',
      fansShort: 'fans',
      noRt: 'No RT',
      noRgb: 'No RGB',
      cache: 'cache',
      towerSpec: 'Air',
      aioSpec: 'AIO',
      upTo: 'Up to',
      lcdScreen: 'LCD Screen',
      quiet: 'Silent',
      modularFull: 'Full-Mod',
      modularSemi: 'Semi-Mod',
      modularNon: 'Non-Mod',
      gpuUpTo: 'GPU max',
      aioUpTo: 'Rad max',
      screen4k: '4K Display',
      woodStyle: 'Walnut',
      aquariumStyle: 'Panoramic',
      meshStyle: 'Airflow',
    },
    summary: {
      title: 'Build Summary',
      errorsFound: (n) => `Compatibility errors: ${n}`,
      compatibleWithWarnings: (n) => `Compatible (${n} notes)`,
      allCompatible: 'All components compatible',
      powerDraw: 'Estimated Power',
      recommendedPsu: 'Recommended PSU: from',
      headroom: (pct) => `${pct}% headroom`,
      overload: 'Overload',
      cpuGpuBalance: 'CPU + GPU Balance',
      systemParts: 'Installed Hardware',
      notSelected: 'Not selected',
      inspectPartTooltip: (name) => `Inspect ${name.toLowerCase()} in 3D`,
      removePartTooltip: 'Remove component',
      diagnostics: 'Compatibility Diagnostics',
      goToFps: 'Launch FPS Test',
      bottleneckBalanced: 'Balanced pairing',
      bottleneckIncomplete: 'Incomplete build',
      bottleneckIncompleteDetail: 'Select both a CPU and GPU to analyze system balance.',
      bottleneckCpu: (pct) => `CPU-bound (~${pct}%)`,
      bottleneckGpu: (pct) => `GPU-bound (~${pct}%)`,
    },
    fps: {
      needCpuGpuTitle: 'Select a CPU and GPU to run the FPS Simulator',
      needCpuGpuDesc:
        'Our simulation model computes GPU load, CPU ceiling (including 3D V-Cache), VRAM allocation, and system RAM impact across 13 modern games.',
      backToConfig: 'Back to Configurator',
      processor: 'Processor',
      graphicsCard: 'Graphics Card',
      ramMemory: 'System Memory',
      ramDefault: 'Default 16 GB (none selected)',
      ramRecommended: '32 GB recommended for AAA',
      singleChannel: 'Single-Channel',
      dualChannel: 'Dual-Channel',
      hwRt: 'Hardware RT',
      noHwRt: 'No Hardware RT',
      avg13Games: '13-Game Average',
      cpuBoundCount: 'CPU-Bound:',
      vramDeficitCount: 'VRAM Deficit:',
      graphicsParams: 'Benchmark Configuration',
      noRtBanner: (gpuName) => `${gpuName} does not support hardware Ray Tracing / Path Tracing`,
      resolution: 'Resolution',
      qualityPreset: 'Graphics Preset',
      presets: { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' },
      rayTracing: 'Ray Tracing',
      off: 'Off',
      upscaler: 'Upscaler',
      native: 'Native',
      upscalerQualities: { quality: 'Quality', balanced: 'Balanced', performance: 'Perf.' },
      frameGen: 'Frame Generation',
      unsupportedGpuTooltip: 'Not supported by the selected GPU',
      dlssTooltip: 'Requires compatible hardware (NVIDIA RTX for DLSS)',
      fgTooltip: 'Unsupported on this GPU tier (DLSS FG: RTX 40/50, MFG: RTX 50)',
      ratings: {
        unplayable: 'Low FPS',
        playable: 'Playable',
        smooth: 'Smooth 60+',
        'high-refresh': '120+ Hz',
        esports: '200+ Hz',
      },
      bottlenecks: {
        Balanced: 'Balanced',
        VRAM: 'VRAM Deficit',
        RAM: 'RAM Deficit',
        CPU: 'CPU-Bound',
        GPU: 'GPU-Bound',
      },
      overLimit: (gb) => `+${gb} GB over limit`,
    },
    settings: {
      title: 'Settings',
      subtitle: '3D rendering fidelity, interface language, and display options',
      languageLabel: 'Interface Language',
      graphicsLabel: '3D Graphics Quality',
      graphicsDesc: 'Maximum studio rendering quality is enabled by default',
      qualityTiers: {
        ultra: {
          title: 'Ultra (Max)',
          badge: 'MAX',
          desc: 'Sobel NormalMaps · N8AO · 1K HDRI · 2K Shadows · 120 SMDs · 2x DPR',
        },
        high: {
          title: 'High',
          badge: 'HIGH',
          desc: 'Sobel NormalMaps · Half-Res N8AO · 512 HDRI · 1K Shadows · 1.5x DPR',
        },
        standard: {
          title: 'Standard',
          badge: 'FAST',
          desc: 'Lightweight mode for laptops and integrated graphics without AO or shadows',
        },
      },
      lightingToneLabel: 'Studio Lighting Tone',
      lightingTones: {
        neutral: 'Neutral Studio',
        cool: 'Cold Space',
        warm: 'Warm Studio',
      },
      effectsLabel: 'Visual Effects & Viewport',
      aoTitle: 'Contact Ambient Occlusion (N8AO)',
      aoDesc: 'Physical micro-shadowing in crevices, heatsink fins, slots, and corners',
      bloomTitle: 'Soft RGB Bloom Glow',
      bloomDesc: 'Selective soft glow strictly from RGB components inside the PC',
      starfieldTitle: 'Deep-Space 3D Starfield',
      starfieldDesc: 'Calm subtle starfield floating behind the chassis on pure black',
      autoRotateTitle: 'Auto-Rotate Showcase',
      autoRotateDesc: 'Slow continuous turntable orbit around the PC or inspected part',
      fpsMonitorTitle: 'Live 3D Viewport FPS Monitor',
      fpsMonitorDesc: 'Displays live rendering frame rate and active quality tier in the corner',
      tempUnitLabel: 'Temperature Units (AIO LCD & HYTE Y70 Displays)',
      celsius: '°C (Celsius)',
      fahrenheit: '°F (Fahrenheit)',
      resetDefaults: 'Reset Defaults',
      done: 'Done',
    },
  },
};
