import { GAMES } from '../data/games';
import {
  FpsSimSettings,
  FrameGenMode,
  GameFpsResult,
  GameProfile,
  PcBuild,
  QualityPreset,
  RayTracingMode,
  ResolutionOption,
  UpscalerQuality,
  UpscalerType,
} from '../types/hardware';

const RES_GPU_COST: Record<ResolutionOption, number> = {
  '1080p': 0.59,
  '1440p': 1.0,
  '4K': 2.08,
};

const RES_VRAM_MULT: Record<ResolutionOption, number> = {
  '1080p': 0.82,
  '1440p': 1.0,
  '4K': 1.32,
};

const RES_CPU_MULT: Record<ResolutionOption, number> = {
  '1080p': 1.0,
  '1440p': 1.04,
  '4K': 1.09,
};

const PRESET_GPU_COST: Record<QualityPreset, number> = {
  low: 0.43,
  medium: 0.63,
  high: 0.82,
  ultra: 1.0,
};

const PRESET_CPU_MULT: Record<QualityPreset, number> = {
  low: 1.24,
  medium: 1.14,
  high: 1.06,
  ultra: 1.0,
};

const PRESET_VRAM_MULT: Record<QualityPreset, number> = {
  low: 0.52,
  medium: 0.7,
  high: 0.86,
  ultra: 1.0,
};

const UPSCALER_GPU_COST: Record<UpscalerQuality, number> = {
  quality: 0.71,
  balanced: 0.6,
  performance: 0.49,
};

export interface CapabilitySummary {
  canUseRT: boolean;
  canUseDLSS: boolean;
  canUseFSR: boolean;
  canUseXeSS: boolean;
  canUseDLSSFG: boolean;
  canUseDLSSMFG: boolean;
  canUseFSRFG: boolean;
}

export function getGpuCapabilities(build: PcBuild): CapabilitySummary {
  const gpu = build.gpu;
  if (!gpu) {
    return {
      canUseRT: false,
      canUseDLSS: false,
      canUseFSR: false,
      canUseXeSS: false,
      canUseDLSSFG: false,
      canUseDLSSMFG: false,
      canUseFSRFG: false,
    };
  }
  return {
    canUseRT: gpu.supportsHardwareRT,
    canUseDLSS: gpu.supportsDLSS,
    canUseFSR: true,
    canUseXeSS: gpu.supportsXeSS,
    canUseDLSSFG: gpu.supportsDLSSFG,
    canUseDLSSMFG: Boolean(gpu.supportsMultiFG),
    canUseFSRFG: gpu.supportsFSRFG,
  };
}

export function simulateGameFps(
  game: GameProfile,
  build: PcBuild,
  settings: FpsSimSettings
): GameFpsResult {
  const { cpu, gpu, ram } = build;
  const warnings: string[] = [];

  if (!cpu || !gpu) {
    return {
      game,
      avgFps: 0,
      onePercentLow: 0,
      estimatedVramGb: 0,
      vramOverflowGb: 0,
      bottleneck: 'Balanced',
      rtApplied: 'off',
      upscalerApplied: 'off',
      frameGenApplied: 'off',
      warnings: ['Выберите процессор и видеокарту для расчёта FPS.'],
      rating: 'unplayable',
    };
  }

  // 1. Validate Ray Tracing / Path Tracing
  let rtApplied: RayTracingMode = settings.rayTracing;
  if (rtApplied !== 'off') {
    if (!gpu.supportsHardwareRT) {
      warnings.push(
        `${gpu.name} не имеет аппаратных RT-ядер — трассировка лучей отключена.`
      );
      rtApplied = 'off';
    } else if (rtApplied === 'pt' && !game.supportsPT) {
      if (game.supportsRT) {
        rtApplied = 'rt';
        warnings.push('Игра не поддерживает Path Tracing — применён стандартный Ray Tracing.');
      } else {
        rtApplied = 'off';
      }
    } else if (rtApplied === 'rt' && !game.supportsRT) {
      rtApplied = 'off';
    }
  }

  // 2. Validate Upscaler
  let upscalerApplied: UpscalerType = settings.upscaler;
  if (upscalerApplied === 'dlss') {
    if (!gpu.supportsDLSS) {
      warnings.push('DLSS поддерживается только видеокартами NVIDIA RTX.');
      upscalerApplied = 'off';
    } else if (!game.supportsDLSS) {
      upscalerApplied = 'off';
    }
  } else if (upscalerApplied === 'fsr') {
    if (!game.supportsFSR) {
      upscalerApplied = 'off';
    }
  } else if (upscalerApplied === 'xess') {
    if (!gpu.supportsXeSS || !game.supportsXeSS) {
      upscalerApplied = 'off';
    }
  }

  // 3. Validate Frame Generation
  let frameGenApplied: FrameGenMode = settings.frameGen;
  if (frameGenApplied !== 'off') {
    if (!game.supportsFG) {
      frameGenApplied = 'off';
    } else if (frameGenApplied === 'dlss-mfg') {
      if (!gpu.supportsMultiFG) {
        warnings.push('DLSS 4 Multi Frame Gen доступен только на NVIDIA RTX 50.');
        frameGenApplied = 'off';
      }
    } else if (frameGenApplied === 'dlss-fg') {
      if (!gpu.supportsDLSSFG) {
        warnings.push('DLSS Frame Generation доступен только на NVIDIA RTX 40 / 50.');
        frameGenApplied = 'off';
      }
    } else if (frameGenApplied === 'fsr-fg') {
      if (!gpu.supportsFSRFG) {
        warnings.push(`${gpu.name} не поддерживает FSR Frame Generation.`);
        frameGenApplied = 'off';
      }
    }
  }

  // 4. Compute GPU effective score & GPU FPS ceiling
  let effectiveGpuScore = gpu.rasterScore;
  let rtGpuMult = 1.0;
  let rtCpuOverhead = 1.0;
  let rtVramAdd = 0;

  if (rtApplied === 'rt') {
    effectiveGpuScore = gpu.rasterScore * 0.45 + gpu.rtScore * 0.55;
    rtGpuMult = game.rtGpuCostMultiplier;
    rtCpuOverhead = 0.87;
    rtVramAdd = game.rtVramExtraGb;
  } else if (rtApplied === 'pt') {
    effectiveGpuScore = gpu.rasterScore * 0.2 + gpu.rtScore * 0.8;
    rtGpuMult = game.ptGpuCostMultiplier ?? game.rtGpuCostMultiplier * 1.75;
    rtCpuOverhead = 0.82;
    rtVramAdd = game.ptVramExtraGb ?? game.rtVramExtraGb * 1.65;
  }

  // Slight efficiency difference between upscalers
  let upscalerGpuCost = 1.0;
  if (upscalerApplied !== 'off') {
    upscalerGpuCost = UPSCALER_GPU_COST[settings.upscalerQuality];
    if (upscalerApplied === 'xess' && gpu.brand !== 'Intel') {
      upscalerGpuCost *= 1.08; // DP4a fallback slightly heavier on non-Intel
    }
  }

  // Reference RTX 5090 (score 100) achieves game.ref1440pUltraFps at 1440p Ultra native
  // Derive GPU ceiling (assuming unconstrained CPU)
  const gpuRefBase = game.ref1440pUltraFps * (1 + game.cpuWeight * 0.45);
  const gpuPerfRatio = Math.max(0.05, effectiveGpuScore / 100);
  const gpuTimeMultiplier =
    RES_GPU_COST[settings.resolution] *
    PRESET_GPU_COST[settings.preset] *
    rtGpuMult *
    upscalerGpuCost;

  let gpuFps = (gpuRefBase * gpuPerfRatio) / gpuTimeMultiplier;

  // 5. Compute CPU FPS ceiling (strongly affected by cpu.gamingScore, X3D cache & RAM speed)
  const x3dFactor = cpu.isX3D ? game.x3dBonus : 1.0;

  let ramPerfFactor = 1.0;
  if (ram) {
    if (ram.sticks === 1) {
      ramPerfFactor *= 0.85; // Single channel hit
      warnings.push('Одноканальная ОЗУ снижает производительность процессора и 1% Low.');
    }
    if (ram.memoryType === 'DDR5') {
      ramPerfFactor *= ram.speedMhz >= 6000 ? 1.04 : 1.01;
    } else {
      ramPerfFactor *= ram.speedMhz >= 3600 ? 0.99 : 0.96;
    }
  }

  // Reference 9800X3D (gamingScore 100, isX3D = true) achieves high CPU ceiling
  const refCpuEffective = 100 * game.x3dBonus;
  const userCpuEffective = cpu.gamingScore * x3dFactor * ramPerfFactor;
  const cpuRatio = Math.max(0.2, userCpuEffective / refCpuEffective);

  // Higher cpuWeight means CPU ceiling is closer to ref1440pUltraFps
  const cpuRefBase = game.ref1440pUltraFps * (2.65 - game.cpuWeight * 1.55);
  const cpuFps =
    cpuRefBase *
    cpuRatio *
    PRESET_CPU_MULT[settings.preset] *
    RES_CPU_MULT[settings.resolution] *
    rtCpuOverhead;

  // 6. Smooth harmonic combination of GPU and CPU ceilings
  const p = 3.2;
  let baseFps = 1 / Math.pow(Math.pow(1 / gpuFps, p) + Math.pow(1 / cpuFps, p), 1 / p);

  // 7. VRAM usage & realistic overflow penalty
  let fgVramAdd = 0;
  if (frameGenApplied === 'dlss-fg') fgVramAdd = 0.75;
  if (frameGenApplied === 'dlss-mfg') fgVramAdd = 1.05;
  if (frameGenApplied === 'fsr-fg') fgVramAdd = 0.65;

  const upscalerVramReduction = upscalerApplied !== 'off' ? 0.92 : 1.0;
  const estimatedVramGb = Number(
    (
      game.baseVram1440pUltraGb *
        RES_VRAM_MULT[settings.resolution] *
        PRESET_VRAM_MULT[settings.preset] *
        upscalerVramReduction +
      rtVramAdd +
      fgVramAdd
    ).toFixed(1)
  );

  const usableVram = gpu.vramGb * 0.95;
  const vramOverflowGb = Math.max(0, Number((estimatedVramGb - usableVram).toFixed(1)));
  let vramPenaltyAvg = 1.0;
  let vramPenaltyLow = 1.0;

  if (vramOverflowGb > 0) {
    const overflowRatio = vramOverflowGb / Math.max(4, gpu.vramGb);
    vramPenaltyAvg = Math.max(0.24, 1 - overflowRatio * 1.35);
    vramPenaltyLow = Math.max(0.14, 1 - overflowRatio * 2.1);
    warnings.push(
      `Нехватка видеопамяти: требуется ~${estimatedVramGb} ГБ при доступных ${gpu.vramGb} ГБ VRAM — возможны сильные фризы и падение FPS.`
    );
  }

  // 8. System RAM capacity penalty
  let ramPenaltyAvg = 1.0;
  let ramPenaltyLow = 1.0;
  if (ram && ram.capacityGb < game.ramDemandGb) {
    if (ram.capacityGb <= 8 && game.ramDemandGb >= 16) {
      ramPenaltyAvg = 0.72;
      ramPenaltyLow = 0.45;
      warnings.push(
        `Недостаточно ОЗУ (${ram.capacityGb} ГБ при рекомендуемых ${game.ramDemandGb} ГБ) — статтеры и своп на диск.`
      );
    } else {
      ramPenaltyAvg = 0.89;
      ramPenaltyLow = 0.72;
      warnings.push(
        `Для плавных 1% Low рекомендуется ${game.ramDemandGb} ГБ ОЗУ (установлено ${ram.capacityGb} ГБ).`
      );
    }
  }

  baseFps = baseFps * vramPenaltyAvg * ramPenaltyAvg;

  // 9. Determine 1% Low ratio before Frame Generation
  let lowRatio = 0.71;
  if (cpu.isX3D) lowRatio += 0.06;
  if (cpu.cores <= 4) lowRatio -= 0.09;
  if (ram && ram.sticks === 1) lowRatio -= 0.08;
  if (gpuFps > cpuFps * 1.15) lowRatio -= 0.05; // CPU-bound games have sharper frame-time spikes
  lowRatio = Math.max(0.45, Math.min(0.84, lowRatio));

  let onePercentLow = baseFps * lowRatio * (vramPenaltyLow / vramPenaltyAvg) * (ramPenaltyLow / ramPenaltyAvg);

  // 10. Apply Frame Generation multiplier (if active)
  let avgFps = baseFps;
  if (frameGenApplied === 'dlss-fg') {
    avgFps = baseFps * 1.62;
    onePercentLow = onePercentLow * 1.34;
  } else if (frameGenApplied === 'dlss-mfg') {
    avgFps = baseFps * 2.42;
    onePercentLow = onePercentLow * 1.72;
  } else if (frameGenApplied === 'fsr-fg') {
    avgFps = baseFps * 1.52;
    onePercentLow = onePercentLow * 1.24;
  }

  // Respect engine caps (Apex Legends = 300)
  if (game.id === 'apex-legends') {
    avgFps = Math.min(300, avgFps);
    onePercentLow = Math.min(avgFps * 0.86, onePercentLow);
  }

  avgFps = Math.max(5, Math.round(avgFps));
  onePercentLow = Math.max(3, Math.min(avgFps - 1, Math.round(onePercentLow)));

  // 11. Bottleneck classification
  let bottleneck: GameFpsResult['bottleneck'] = 'Balanced';
  if (vramOverflowGb >= 0.6) {
    bottleneck = 'VRAM';
  } else if (ram && ram.capacityGb <= 8 && game.ramDemandGb >= 16) {
    bottleneck = 'RAM';
  } else if (cpuFps < gpuFps * 0.84) {
    bottleneck = 'CPU';
  } else if (gpuFps < cpuFps * 0.84) {
    bottleneck = 'GPU';
  }

  // 12. Comfort rating
  let rating: GameFpsResult['rating'] = 'playable';
  if (avgFps < 30 || onePercentLow < 18) rating = 'unplayable';
  else if (avgFps < 60) rating = 'playable';
  else if (avgFps < 120) rating = 'smooth';
  else if (avgFps < 200) rating = 'high-refresh';
  else rating = 'esports';

  return {
    game,
    avgFps,
    onePercentLow,
    estimatedVramGb,
    vramOverflowGb,
    bottleneck,
    rtApplied,
    upscalerApplied,
    frameGenApplied,
    warnings,
    rating,
  };
}

export function simulateAllGames(build: PcBuild, settings: FpsSimSettings): GameFpsResult[] {
  return GAMES.map((game) => simulateGameFps(game, build, settings));
}
