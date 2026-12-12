export type ComponentCategory =
  | 'cpu'
  | 'gpu'
  | 'motherboard'
  | 'ram'
  | 'cooler'
  | 'storage'
  | 'psu'
  | 'case';

export type CpuSocket = 'AM4' | 'AM5' | 'LGA1200' | 'LGA1700' | 'LGA1851';
export type MemoryType = 'DDR4' | 'DDR5';
export type FormFactor = 'ITX' | 'mATX' | 'ATX' | 'E-ATX';

export type GpuBrand = 'NVIDIA' | 'AMD' | 'Intel';
export type CpuBrand = 'AMD' | 'Intel';

export type PowerConnectorType =
  | 'none'
  | '6-pin'
  | '8-pin'
  | '2x8-pin'
  | '3x8-pin'
  | '12VHPWR';

export interface CpuComponent {
  id: string;
  name: string;
  shortName: string;
  brand: CpuBrand;
  series: string;
  socket: CpuSocket;
  cores: number;
  threads: number;
  baseClockGhz: number;
  boostClockGhz: number;
  tdpW: number;
  maxPowerW: number;
  l3CacheMb: number;
  isX3D?: boolean;
  /** Relative gaming single/cache score (Ryzen 7 9800X3D ~ 100) */
  gamingScore: number;
  /** Multi-threaded workload score (Ryzen 9 9950X ~ 100) */
  multiScore: number;
  supportedMemory: MemoryType[];
  engravingLines: [string, string, string];
  releaseYear: number;
}

export interface GpuComponent {
  id: string;
  name: string;
  brand: GpuBrand;
  series: string;
  vramGb: number;
  vramType: string;
  busWidthBit: number;
  tdpW: number;
  recommendedPsuW: number;
  lengthMm: number;
  slots: number; // 2.0 to 3.5
  fans: 1 | 2 | 3;
  powerConnector: PowerConnectorType;
  /** Relative 1440p raster performance (RTX 5090 = 100) */
  rasterScore: number;
  /** Relative Ray Tracing capability (0 = no hardware RT, RTX 5090 = 100) */
  rtScore: number;
  supportsHardwareRT: boolean;
  supportsDLSS: boolean;
  dlssVersion?: '2' | '3' | '4';
  supportsDLSSFG: boolean; // RTX 40 / 50 only
  supportsMultiFG?: boolean; // RTX 50 only
  supportsFSRFG: boolean;
  supportsXeSS: boolean;
  shroudColor: string;
  accentColor: string;
  hasRgb: boolean;
  rgbColor?: string;
  designStyle: 'founders' | 'partner-dark' | 'partner-silver' | 'amd-ref' | 'intel-arc';
  releaseYear: number;
}

export interface MotherboardComponent {
  id: string;
  name: string;
  brand: string;
  chipset: string;
  socket: CpuSocket;
  memoryType: MemoryType;
  memorySlots: 2 | 4;
  maxMemoryGb: number;
  formFactor: FormFactor;
  m2Slots: number;
  pcieVersion: '3.0' | '4.0' | '5.0';
  vrmTier: 'entry' | 'mid' | 'high' | 'flagship';
  pcbColor: string;
  heatsinkColor: string;
  accentColor: string;
  hasRgb: boolean;
  powerDrawW: number;
}

export interface RamComponent {
  id: string;
  name: string;
  brand: string;
  memoryType: MemoryType;
  capacityGb: number;
  sticks: 1 | 2 | 4;
  speedMhz: number;
  cl: number;
  hasRgb: boolean;
  heatspreaderColor: string;
  heightMm: number;
  powerDrawW: number;
}

export interface CoolerComponent {
  id: string;
  name: string;
  brand: string;
  type: 'air-single' | 'air-dual' | 'aio-240' | 'aio-360' | 'aio-420';
  tdpRatingW: number;
  heightMm: number; // tower height or pump block height
  radiatorMm?: 240 | 360 | 420;
  supportedSockets: CpuSocket[];
  hasRgb: boolean;
  hasLcdScreen?: boolean;
  colorScheme: 'black' | 'silver' | 'noctua' | 'white';
  powerDrawW: number;
}

export interface StorageComponent {
  id: string;
  name: string;
  brand: string;
  interfaceType: 'SATA HDD' | 'SATA SSD' | 'NVMe PCIe 3.0' | 'NVMe PCIe 4.0' | 'NVMe PCIe 5.0';
  formFactor: 'M.2' | '2.5-inch' | '3.5-inch';
  capacityGb: number;
  readMBs: number;
  writeMBs: number;
  rpm?: 5400 | 7200;
  cacheMb?: number;
  hasHeatsink?: boolean;
  accentColor: string;
  powerDrawW: number;
}

export interface PsuComponent {
  id: string;
  name: string;
  brand: string;
  wattage: number;
  efficiency: '80+ Bronze' | '80+ Gold' | '80+ Platinum' | '80+ Titanium';
  modular: 'Non-Modular' | 'Semi-Modular' | 'Full-Modular';
  atx3: boolean;
  has12VHPWR: boolean;
  lengthMm: number;
  color: string;
}

export type CaseDesignStyle =
  | 'mesh-classic'
  | 'wood-north'
  | 'aquarium'
  | 'hyte-y70'
  | 'mini-mesh';

export interface CaseComponent {
  id: string;
  name: string;
  brand: string;
  sizeClass: 'Mini-Tower' | 'Mid-Tower' | 'Full-Tower';
  designStyle: CaseDesignStyle;
  supportedFormFactors: FormFactor[];
  maxGpuLengthMm: number;
  maxCoolerHeightMm: number;
  maxRadiatorMm: 240 | 360 | 420;
  includedFans: number;
  hasTouchScreen?: boolean;
  primaryColor: string;
  accentColor: string;
  dimensionsMm: [number, number, number]; // [W, H, D]
}

export interface PcBuild {
  cpu: CpuComponent | null;
  gpu: GpuComponent | null;
  motherboard: MotherboardComponent | null;
  ram: RamComponent | null;
  cooler: CoolerComponent | null;
  storage: StorageComponent | null;
  psu: PsuComponent | null;
  pcCase: CaseComponent | null;
}

export interface BuildPreset {
  id: string;
  name: string;
  subtitle: string;
  tier: string;
  componentIds: {
    cpu: string;
    gpu: string;
    motherboard: string;
    ram: string;
    cooler: string;
    storage: string;
    psu: string;
    pcCase: string;
  };
}

export type CompatibilitySeverity = 'error' | 'warning' | 'info';

export interface CompatibilityIssue {
  id: string;
  severity: CompatibilitySeverity;
  category: ComponentCategory | 'general';
  title: string;
  description: string;
}

export interface BottleneckAnalysis {
  status: 'balanced' | 'cpu-bound' | 'gpu-bound' | 'incomplete';
  percent: number; // 0-100 imbalance
  label: string;
  detail: string;
}

export interface CompatibilityReport {
  isCompatible: boolean;
  issues: CompatibilityIssue[];
  estimatedWattageW: number;
  recommendedPsuW: number;
  psuHeadroomPercent: number | null;
  bottleneck: BottleneckAnalysis;
  completionCount: number;
}

export type RgbMode = 'off' | 'white' | 'ice' | 'amber' | 'spectrum' | 'cosmic';

export interface SceneControlsState {
  viewMode: 'assembly' | 'inspect';
  inspectTarget: ComponentCategory;
  sideGlassOpen: boolean;
  exploded: boolean;
  rgbMode: RgbMode;
  fansSpinning: boolean;
  cameraResetNonce: number;
}

export type ResolutionOption = '1080p' | '1440p' | '4K';
export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type RayTracingMode = 'off' | 'rt' | 'pt';
export type UpscalerType = 'off' | 'dlss' | 'fsr' | 'xess';
export type UpscalerQuality = 'quality' | 'balanced' | 'performance';
export type FrameGenMode = 'off' | 'dlss-fg' | 'dlss-mfg' | 'fsr-fg';

export interface FpsSimSettings {
  resolution: ResolutionOption;
  preset: QualityPreset;
  rayTracing: RayTracingMode;
  upscaler: UpscalerType;
  upscalerQuality: UpscalerQuality;
  frameGen: FrameGenMode;
}

export interface GameProfile {
  id: string;
  title: string;
  genre: string;
  engine: string;
  /** Baseline avg FPS on reference RTX 5090 + 9800X3D at 1440p Ultra native */
  ref1440pUltraFps: number;
  /** How heavily the game leans on CPU (0.15 = very GPU heavy, 0.85 = extreme esports CPU heavy) */
  cpuWeight: number;
  /** Extra bonus multiplier for AMD 3D V-Cache CPUs (1.0 = none, 1.28 = huge gain) */
  x3dBonus: number;
  /** Base VRAM requirement in GB at 1440p Ultra (no RT) */
  baseVram1440pUltraGb: number;
  supportsRT: boolean;
  supportsPT: boolean;
  rtGpuCostMultiplier: number; // e.g. 1.55 means RT takes 1.55x GPU time
  ptGpuCostMultiplier?: number;
  rtVramExtraGb: number;
  ptVramExtraGb?: number;
  supportsDLSS: boolean;
  supportsFSR: boolean;
  supportsXeSS: boolean;
  supportsFG: boolean;
  ramDemandGb: number; // e.g. 16 or 32 (Tarkov, Hogwarts, STALKER 2)
  isEsports?: boolean;
  note?: string;
}

export interface GameFpsResult {
  game: GameProfile;
  avgFps: number;
  onePercentLow: number;
  estimatedVramGb: number;
  vramOverflowGb: number;
  bottleneck: 'GPU' | 'CPU' | 'VRAM' | 'RAM' | 'Balanced';
  rtApplied: RayTracingMode;
  upscalerApplied: UpscalerType;
  frameGenApplied: FrameGenMode;
  warnings: string[];
  rating: 'unplayable' | 'playable' | 'smooth' | 'high-refresh' | 'esports';
}
