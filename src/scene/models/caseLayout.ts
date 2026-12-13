import { CaseComponent } from '../../types/hardware';

export interface CaseLayoutMetrics {
  W: number;
  H: number;
  D: number;
  t: number;
  isAquarium: boolean;
  isHyte: boolean;
  isWood: boolean;
  isDualChamber: boolean;
  isCompactCase: boolean;
  trayZ: number;
  trayCenterX: number;
  trayWidth: number;
  trayRightEdge: number;
  grommetRightX: number;
  grommetTopX: number;
  grommetTopY: number;
  grommetBotY: number;
  sideFanSize: number;
  sideFanStep: number;
  sideFanX: number;
  sideFanZ: number;
  frontFanCount: number;
  frontFanSize: number;
  frontFanStep: number;
  rearFanSize: number;
  rearFanZ: number;
  rearFanY: number;
}

/**
 * Single source of truth for case interior tray, rubber grommet, and fan coordinates.
 * Shared between CaseModel and PCAssembly so every cable enters its grommet with 0mm error!
 */
export function getCaseLayoutMetrics(pcCase?: CaseComponent | null): CaseLayoutMetrics {
  const W = pcCase ? pcCase.dimensionsMm[0] / 100 : 2.35;
  const H = pcCase ? pcCase.dimensionsMm[1] / 100 : 4.7;
  const D = pcCase ? pcCase.dimensionsMm[2] / 100 : 4.6;
  const t = 0.07;

  const isAquarium = pcCase?.designStyle === 'aquarium';
  const isHyte = pcCase?.designStyle === 'hyte-y70';
  const isWood = pcCase?.designStyle === 'wood-north';
  const isDualChamber = Boolean(isAquarium || isHyte);
  const isCompactCase = H < 4.0;

  const frontFanCount = H > 4.2 ? 3 : 2;
  const frontFanSize = Math.min(1.06, (H - 0.88) / frontFanCount - 0.06);
  const frontFanStep = frontFanSize + 0.08;

  const sideFanSize = Math.min(1.04, (H - 0.72) / 3 - 0.05);
  const sideFanStep = sideFanSize + 0.05;
  const sideFanX = D / 2 - 0.72;
  const sideFanZ = -W / 2 + 0.85;

  const rearFanSize = isDualChamber
    ? Math.min(1.04, W - 1.2)
    : Math.min(1.0, W - 0.88);
  const rearFanZ = isDualChamber
    ? 0.48
    : Math.min(W / 2 - 0.62, Math.max(0.24, -W / 2 + 1.14));
  const rearFanY = Math.min(H * 0.17, H / 2 - 0.85);

  const trayZ = -W / 2 + (isDualChamber ? 0.96 : 0.24);
  const trayLeftEdge = -D / 2 + t + 0.02;
  const trayRightEdge = isDualChamber
    ? sideFanX - sideFanSize / 2 - 0.06
    : Math.min(D / 2 - 0.56, -0.25 + D * 0.36);
  const trayWidth = Math.max(2.0, trayRightEdge - trayLeftEdge);
  const trayCenterX = (trayLeftEdge + trayRightEdge) / 2;

  const grommetRightX = trayRightEdge - 0.22;
  const grommetTopX = -D / 2 + 0.72;
  const grommetTopY = H / 2 - 0.42;
  const grommetBotY = -H / 2 + (isDualChamber ? 0.38 : isCompactCase ? 1.0 : 1.08);

  return {
    W,
    H,
    D,
    t,
    isAquarium,
    isHyte,
    isWood,
    isDualChamber,
    isCompactCase,
    trayZ,
    trayCenterX,
    trayWidth,
    trayRightEdge,
    grommetRightX,
    grommetTopX,
    grommetTopY,
    grommetBotY,
    sideFanSize,
    sideFanStep,
    sideFanX,
    sideFanZ,
    frontFanCount,
    frontFanSize,
    frontFanStep,
    rearFanSize,
    rearFanZ,
    rearFanY,
  };
}
