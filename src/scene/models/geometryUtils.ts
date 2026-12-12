import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const roundedBoxCache = new Map<string, THREE.BufferGeometry>();
const fanBladeCache = new Map<string, THREE.BufferGeometry>();

/**
 * Cached chamfered/beveled box geometry so hardware shrouds, heatsinks,
 * RAM modules, and enclosures catch crisp metallic edge highlights.
 */
export function getRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  radius = 0.02,
  segments = 3
): THREE.BufferGeometry {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${radius.toFixed(3)}_${segments}`;
  const hit = roundedBoxCache.get(key);
  if (hit) return hit;

  const safeRadius = Math.min(radius, Math.min(w, h, d) * 0.42);
  const geo = new RoundedBoxGeometry(w, h, d, segments, safeRadius);
  roundedBoxCache.set(key, geo);
  return geo;
}

/**
 * Sculpted swept sickle-profile axial fan blade geometry (much more realistic
 * than flat rectangular strips, with smooth curved leading & trailing edges).
 */
export function getSweptFanBladeGeometry(radius: number): THREE.BufferGeometry {
  const key = `blade-${radius.toFixed(3)}`;
  const hit = fanBladeCache.get(key);
  if (hit) return hit;

  const len = radius * 0.68;
  const chord = radius * 0.25;

  const shape = new THREE.Shape();
  shape.moveTo(0, -chord * 0.28);
  shape.bezierCurveTo(
    len * 0.32,
    -chord * 0.52,
    len * 0.72,
    -chord * 0.48,
    len,
    -chord * 0.08
  );
  shape.quadraticCurveTo(len * 1.03, chord * 0.16, len * 0.94, chord * 0.34);
  shape.bezierCurveTo(
    len * 0.62,
    chord * 0.48,
    len * 0.28,
    chord * 0.38,
    0,
    chord * 0.24
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, radius * 0.028),
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });

  // Subtle aerodynamic twist along blade span (X axis)
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const frac = Math.max(0, Math.min(1, x / len));
    const twist = 0.56 - frac * 0.24; // steeper pitch near hub, flatter near tip
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);
    const ny = y * cosT - z * sinT;
    const nz = y * sinT + z * cosT;
    // Slight forward cup curvature
    const cup = Math.sin(frac * Math.PI) * radius * 0.03;
    pos.setXYZ(i, x, ny, nz + cup);
  }
  geo.computeVertexNormals();

  fanBladeCache.set(key, geo);
  return geo;
}

/**
 * Generates a realistic U-bent sintered copper heatpipe curving out of the
 * coldplate base up through a tower cooler fin stack.
 */
export function createTowerHeatpipeGeometry(
  offsetX: number,
  offsetY: number,
  height: number,
  radius = 0.023
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, offsetY * 0.55, 0.04),
    new THREE.Vector3(offsetX * 0.65, offsetY * 0.85, 0.14),
    new THREE.Vector3(offsetX, offsetY, 0.32),
    new THREE.Vector3(offsetX, offsetY, height * 0.94),
  ]);
  return new THREE.TubeGeometry(curve, 18, radius, 12, false);
}
