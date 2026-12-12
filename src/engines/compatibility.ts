import {
  BottleneckAnalysis,
  CaseComponent,
  CompatibilityIssue,
  CompatibilityReport,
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

export function calculateEstimatedWattage(build: PcBuild): number {
  const cpuPower = build.cpu ? build.cpu.maxPowerW : 0;
  const gpuPower = build.gpu ? build.gpu.tdpW : 0;
  const mbPower = build.motherboard ? build.motherboard.powerDrawW : 0;
  const ramPower = build.ram ? build.ram.powerDrawW : 0;
  const coolerPower = build.cooler ? build.cooler.powerDrawW : 0;
  const storagePower = build.storage ? build.storage.powerDrawW : 0;
  const caseFansPower = build.pcCase ? build.pcCase.includedFans * 4 : 0;
  const miscOverhead = build.motherboard || build.cpu ? 25 : 0;

  return Math.round(
    cpuPower + gpuPower + mbPower + ramPower + coolerPower + storagePower + caseFansPower + miscOverhead
  );
}

export function analyzeBottleneck(
  cpu: CpuComponent | null,
  gpu: GpuComponent | null
): BottleneckAnalysis {
  if (!cpu || !gpu) {
    return {
      status: 'incomplete',
      percent: 0,
      label: 'Недостаточно данных',
      detail: 'Выберите процессор и видеокарту для расчёта баланса системы.',
    };
  }

  // Compare gaming capability on comparable 0-100 scale
  // A balanced pair around 1440p has cpu.gamingScore roughly aligned with gpu.rasterScore * 1.15 + 15
  const idealCpuForGpu = Math.min(100, gpu.rasterScore * 0.85 + 20);
  const diff = cpu.gamingScore - idealCpuForGpu;

  if (Math.abs(diff) <= 13) {
    return {
      status: 'balanced',
      percent: Math.round(Math.abs(diff)),
      label: 'Сбалансированная связка',
      detail: `${cpu.shortName} и ${gpu.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')} отлично раскрывают потенциал друг друга.`,
    };
  }

  if (diff < -13) {
    const pct = Math.min(65, Math.round(Math.abs(diff) * 1.15));
    return {
      status: 'cpu-bound',
      percent: pct,
      label: `Упор в процессор (~${pct}%)`,
      detail: `${cpu.shortName} может ограничивать потенциал видеокарты в 1080p и киберспортивных играх.`,
    };
  }

  const pct = Math.min(65, Math.round(diff * 0.95));
  return {
    status: 'gpu-bound',
    percent: pct,
    label: `Упор в видеокарту (~${pct}%)`,
    detail: `Запас процессора ${cpu.shortName} значительно превышает мощность текущей видеокарты — хороший задел под апгрейд GPU.`,
  };
}

export function evaluateCompatibility(build: PcBuild): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];
  const { cpu, gpu, motherboard, ram, cooler, storage, psu, pcCase } = build;

  const estimatedWattageW = calculateEstimatedWattage(build);
  const recommendedByLoad = Math.ceil((estimatedWattageW * 1.3) / 50) * 50;
  const recommendedPsuW = Math.max(450, recommendedByLoad, gpu?.recommendedPsuW ?? 0);

  // 1. CPU <-> Motherboard socket
  if (cpu && motherboard && cpu.socket !== motherboard.socket) {
    issues.push({
      id: 'cpu-mb-socket',
      severity: 'error',
      category: 'motherboard',
      title: 'Несовместимый сокет CPU и материнской платы',
      description: `${cpu.shortName} использует сокет ${cpu.socket}, а материнская плата ${motherboard.name} — ${motherboard.socket}.`,
    });
  }

  // 2. RAM <-> Motherboard type, slots, capacity
  if (ram && motherboard) {
    if (ram.memoryType !== motherboard.memoryType) {
      issues.push({
        id: 'ram-mb-type',
        severity: 'error',
        category: 'ram',
        title: 'Несовместимый тип ОЗУ',
        description: `Выбрана память ${ram.memoryType}, но материнская плата ${motherboard.name} поддерживает только ${motherboard.memoryType}.`,
      });
    }
    if (ram.sticks > motherboard.memorySlots) {
      issues.push({
        id: 'ram-mb-slots',
        severity: 'error',
        category: 'ram',
        title: 'Недостаточно слотов ОЗУ',
        description: `В комплекте ${ram.sticks} модуля, а на материнской плате только ${motherboard.memorySlots} слота DIMM.`,
      });
    }
    if (ram.capacityGb > motherboard.maxMemoryGb) {
      issues.push({
        id: 'ram-mb-maxcap',
        severity: 'error',
        category: 'ram',
        title: 'Превышен максимальный объём ОЗУ',
        description: `Материнская плата поддерживает до ${motherboard.maxMemoryGb} ГБ памяти, выбрано ${ram.capacityGb} ГБ.`,
      });
    }
  }

  // 3. CPU <-> RAM type
  if (cpu && ram && !cpu.supportedMemory.includes(ram.memoryType)) {
    issues.push({
      id: 'cpu-ram-type',
      severity: 'error',
      category: 'ram',
      title: 'Процессор не поддерживает этот тип ОЗУ',
      description: `${cpu.shortName} работает только с ${cpu.supportedMemory.join('/')}, выбрана ${ram.memoryType}.`,
    });
  }

  // 4. Single channel RAM warning
  if (ram && ram.sticks === 1) {
    issues.push({
      id: 'ram-single-channel',
      severity: 'warning',
      category: 'ram',
      title: 'Одноканальный режим памяти',
      description: 'Один модуль ОЗУ снижает пропускную способность и заметно ухудшает 1% Low в играх.',
    });
  }

  // 5. Cooler <-> CPU socket & TDP
  if (cooler && cpu) {
    if (!cooler.supportedSockets.includes(cpu.socket)) {
      issues.push({
        id: 'cooler-socket',
        severity: 'error',
        category: 'cooler',
        title: 'Крепление кулера не подходит к сокету',
        description: `${cooler.name} не поддерживает сокет ${cpu.socket}.`,
      });
    }
    if (cooler.tdpRatingW < cpu.maxPowerW * 0.85) {
      issues.push({
        id: 'cooler-tdp-low',
        severity: 'error',
        category: 'cooler',
        title: 'Недостаточная мощность охлаждения',
        description: `Пиковое тепловыделение ${cpu.shortName} достигает ${cpu.maxPowerW} Вт, а кулер рассчитан на ${cooler.tdpRatingW} Вт — возможен троттлинг.`,
      });
    } else if (cooler.tdpRatingW < cpu.maxPowerW * 1.05) {
      issues.push({
        id: 'cooler-tdp-tight',
        severity: 'warning',
        category: 'cooler',
        title: 'Охлаждение с небольшим запасом',
        description: `Кулер (${cooler.tdpRatingW} Вт) справится с ${cpu.shortName} (${cpu.maxPowerW} Вт), но под полной нагрузкой будет шумнее.`,
      });
    }
  }

  // 6. Motherboard VRM vs High-power CPU
  if (cpu && motherboard && cpu.maxPowerW >= 200 && motherboard.vrmTier === 'entry') {
    issues.push({
      id: 'mb-vrm-weak',
      severity: 'warning',
      category: 'motherboard',
      title: 'Слабая подсистема питания (VRM)',
      description: `Плата ${motherboard.chipset} начального уровня не рекомендуется для процессора с потреблением до ${cpu.maxPowerW} Вт.`,
    });
  }

  // 7. Case <-> Motherboard form factor
  if (pcCase && motherboard && !pcCase.supportedFormFactors.includes(motherboard.formFactor)) {
    issues.push({
      id: 'case-mb-ff',
      severity: 'error',
      category: 'case',
      title: 'Материнская плата не поместится в корпус',
      description: `${pcCase.name} поддерживает ${pcCase.supportedFormFactors.join(', ')}, а выбранная плата — ${motherboard.formFactor}.`,
    });
  }

  // 8. Case <-> GPU length
  if (pcCase && gpu) {
    if (gpu.lengthMm > pcCase.maxGpuLengthMm) {
      issues.push({
        id: 'case-gpu-length',
        severity: 'error',
        category: 'gpu',
        title: 'Видеокарта длиннее допустимого для корпуса',
        description: `Длина ${gpu.name} составляет ${gpu.lengthMm} мм, а корпус ${pcCase.name} вмещает до ${pcCase.maxGpuLengthMm} мм.`,
      });
    } else if (gpu.lengthMm > pcCase.maxGpuLengthMm - 15) {
      issues.push({
        id: 'case-gpu-tight',
        severity: 'warning',
        category: 'gpu',
        title: 'Минимальный зазор для видеокарты',
        description: `Запас по длине видеокарты всего ${pcCase.maxGpuLengthMm - gpu.lengthMm} мм — при установке фронтальной СЖО места может не хватить.`,
      });
    }
  }

  // 9. Case <-> Cooler clearance (height or radiator)
  if (pcCase && cooler) {
    if (cooler.radiatorMm) {
      if (cooler.radiatorMm > pcCase.maxRadiatorMm) {
        issues.push({
          id: 'case-rad-size',
          severity: 'error',
          category: 'cooler',
          title: 'Радиатор СЖО не поддерживается корпусом',
          description: `СЖО ${cooler.radiatorMm} мм не помещается в ${pcCase.name} (максимум ${pcCase.maxRadiatorMm} мм).`,
        });
      }
    } else if (cooler.heightMm > pcCase.maxCoolerHeightMm) {
      issues.push({
        id: 'case-cooler-height',
        severity: 'error',
        category: 'cooler',
        title: 'Башенный кулер выше допустимого для корпуса',
        description: `Высота кулера ${cooler.heightMm} мм превышает лимит корпуса ${pcCase.maxCoolerHeightMm} мм.`,
      });
    }
  }

  // 10. PSU Wattage & 12VHPWR
  let psuHeadroomPercent: number | null = null;
  if (psu) {
    psuHeadroomPercent =
      estimatedWattageW > 0
        ? Math.round(((psu.wattage - estimatedWattageW) / psu.wattage) * 100)
        : 100;

    if (psu.wattage < estimatedWattageW) {
      issues.push({
        id: 'psu-insufficient',
        severity: 'error',
        category: 'psu',
        title: 'Недостаточная мощность блока питания',
        description: `Расчётное пиковое потребление сборки ${estimatedWattageW} Вт превышает номинал БП (${psu.wattage} Вт). Рекомендуется от ${recommendedPsuW} Вт.`,
      });
    } else if (psu.wattage < recommendedPsuW) {
      issues.push({
        id: 'psu-tight',
        severity: 'warning',
        category: 'psu',
        title: 'Малый запас мощности БП',
        description: `БП ${psu.wattage} Вт запустит сборку (${estimatedWattageW} Вт), но для тихой и стабильной работы рекомендуется от ${recommendedPsuW} Вт.`,
      });
    }

    if (gpu && gpu.powerConnector === '12VHPWR' && !psu.has12VHPWR) {
      issues.push({
        id: 'psu-12vhpwr',
        severity: 'info',
        category: 'psu',
        title: 'Потребуется переходник 12VHPWR',
        description: `У ${psu.name} нет нативного кабеля 12VHPWR — используйте комплектный переходник видеокарты.`,
      });
    }
  }

  // 11. Storage PCIe 5.0 & HDD advisory notes
  if (storage && motherboard) {
    if (storage.interfaceType === 'NVMe PCIe 5.0' && motherboard.pcieVersion !== '5.0') {
      issues.push({
        id: 'storage-pcie-gen',
        severity: 'info',
        category: 'storage',
        title: 'Ограничение скорости PCIe для SSD',
        description: `Накопитель PCIe 5.0 будет работать на плате ${motherboard.chipset} в режиме PCIe ${motherboard.pcieVersion}.`,
      });
    }
  }
  if (storage && storage.formFactor === '3.5-inch') {
    issues.push({
      id: 'storage-hdd-info',
      severity: 'info',
      category: 'storage',
      title: 'Выбран механический жёсткий диск (HDD)',
      description:
        'Отлично подходит для хранения больших архивов, но для быстрой загрузки ОС и современных игр (Cyberpunk 2077, S.T.A.L.K.E.R. 2) рекомендуется NVMe SSD.',
    });
  }

  const bottleneck = analyzeBottleneck(cpu, gpu);
  const completionCount = [cpu, gpu, motherboard, ram, cooler, storage, psu, pcCase].filter(
    Boolean
  ).length;

  const isCompatible = !issues.some((i) => i.severity === 'error');

  return {
    isCompatible,
    issues,
    estimatedWattageW,
    recommendedPsuW,
    psuHeadroomPercent,
    bottleneck,
    completionCount,
  };
}

export function isItemCompatibleWithBuild(
  category: ComponentCategory,
  item:
    | CpuComponent
    | GpuComponent
    | MotherboardComponent
    | RamComponent
    | CoolerComponent
    | StorageComponent
    | PsuComponent
    | CaseComponent,
  build: PcBuild
): boolean {
  const hypothetical: PcBuild = { ...build };
  switch (category) {
    case 'cpu':
      hypothetical.cpu = item as CpuComponent;
      break;
    case 'gpu':
      hypothetical.gpu = item as GpuComponent;
      break;
    case 'motherboard':
      hypothetical.motherboard = item as MotherboardComponent;
      break;
    case 'ram':
      hypothetical.ram = item as RamComponent;
      break;
    case 'cooler':
      hypothetical.cooler = item as CoolerComponent;
      break;
    case 'storage':
      hypothetical.storage = item as StorageComponent;
      break;
    case 'psu':
      hypothetical.psu = item as PsuComponent;
      break;
    case 'case':
      hypothetical.pcCase = item as CaseComponent;
      break;
  }

  const report = evaluateCompatibility(hypothetical);
  // Check if any error specifically involves the newly chosen category or breaks existing compatibility
  return report.isCompatible;
}
