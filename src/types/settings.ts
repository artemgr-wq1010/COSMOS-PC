export type AppLanguage = 'ru' | 'en';
export type GraphicsQuality = 'standard' | 'high' | 'ultra';
export type StudioLightTone = 'neutral' | 'cool' | 'warm';
export type TemperatureUnit = 'C' | 'F';

export interface AppSettings {
  language: AppLanguage;
  graphicsQuality: GraphicsQuality;
  ambientOcclusion: boolean;
  bloomEnabled: boolean;
  starfieldEnabled: boolean;
  autoRotate: boolean;
  showViewportFps: boolean;
  studioLightTone: StudioLightTone;
  temperatureUnit: TemperatureUnit;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  language: 'ru',
  graphicsQuality: 'ultra',
  ambientOcclusion: true,
  bloomEnabled: true,
  starfieldEnabled: true,
  autoRotate: false,
  showViewportFps: false,
  studioLightTone: 'neutral',
  temperatureUnit: 'C',
};

const STORAGE_KEY = 'cosmos-pc-settings-v1';

export function loadAppSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_APP_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatTemp(tempC: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°F`;
  }
  return `${tempC}°C`;
}

export function formatTempShort(tempC: number, unit: TemperatureUnit): string {
  if (unit === 'F') {
    return `${Math.round((tempC * 9) / 5 + 32)}°`;
  }
  return `${tempC}°`;
}
