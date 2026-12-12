import * as THREE from 'three';
import { RgbMode } from '../../types/hardware';

export function getRgbColorHex(mode: RgbMode, fallback = '#ffffff'): string {
  switch (mode) {
    case 'off':
      return '#000000';
    case 'white':
      return '#f0f4ff';
    case 'ice':
      return '#93c5fd';
    case 'amber':
      return '#f5b971';
    case 'cosmic':
      return '#a5b4fc';
    case 'spectrum':
      return fallback;
  }
}

export function updateRgbMaterial(
  mat: THREE.MeshStandardMaterial | null,
  mode: RgbMode,
  elapsedTime: number,
  phaseOffset = 0,
  intensity = 2.0
) {
  if (!mat) return;
  if (mode === 'off') {
    mat.emissive.set('#000000');
    mat.emissiveIntensity = 0;
    return;
  }
  if (mode === 'spectrum') {
    const hue = ((elapsedTime * 0.08 + phaseOffset) % 1 + 1) % 1;
    mat.emissive.setHSL(hue, 0.72, 0.56);
    mat.emissiveIntensity = intensity;
  } else if (mode === 'cosmic') {
    // Calm slow drift between deep indigo, cool silver-blue, and muted violet
    const t = 0.5 + 0.5 * Math.sin(elapsedTime * 0.45 + phaseOffset * Math.PI * 2);
    const hue = 0.61 + t * 0.12;
    mat.emissive.setHSL(hue, 0.52, 0.62);
    mat.emissiveIntensity = intensity * 0.85;
  } else {
    mat.emissive.set(getRgbColorHex(mode));
    mat.emissiveIntensity = intensity * 0.85;
  }
}
