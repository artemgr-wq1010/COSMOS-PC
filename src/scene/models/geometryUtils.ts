import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const roundedBoxCache = new Map<string, THREE.BufferGeometry>();
const fanBladeCache = new Map<string, THREE.BufferGeometry>();
const hollowFanFrameCache = new Map<string, THREE.BufferGeometry>();
const gpuShroudCutoutCache = new Map<string, THREE.BufferGeometry>();
const rearWallCutoutCache = new Map<string, THREE.BufferGeometry>();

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
 * True hollow extruded PC fan frame (rounded square exterior with circular bore hole
 * punched all the way through Z) so spinning rotor blades & stator struts are 100% visible!
 */
export function getHollowFanFrameGeometry(
  size: number,
  depth = 0.2,
  holeRadiusRatio = 0.445
): THREE.BufferGeometry {
  const key = `hframe-${size.toFixed(3)}-${depth.toFixed(3)}-${holeRadiusRatio.toFixed(3)}`;
  const hit = hollowFanFrameCache.get(key);
  if (hit) return hit;

  const half = size / 2;
  const cornerR = Math.min(size * 0.095, 0.1);
  const holeR = size * holeRadiusRatio;

  const shape = new THREE.Shape();
  shape.moveTo(-half + cornerR, -half);
  shape.lineTo(half - cornerR, -half);
  shape.quadraticCurveTo(half, -half, half, -half + cornerR);
  shape.lineTo(half, half - cornerR);
  shape.quadraticCurveTo(half, half, half - cornerR, half);
  shape.lineTo(-half + cornerR, half);
  shape.quadraticCurveTo(-half, half, -half, half - cornerR);
  shape.lineTo(-half, -half + cornerR);
  shape.quadraticCurveTo(-half, -half, -half + cornerR, -half);

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const bevel = Math.min(0.012, depth * 0.08);
  const extrudeDepth = Math.max(0.04, depth - bevel * 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geo.translate(0, 0, -extrudeDepth / 2);
  geo.computeVertexNormals();

  hollowFanFrameCache.set(key, geo);
  return geo;
}

/**
 * Hollow GPU bottom fan shroud with real circular apertures punched for each axial fan
 * so spinning blades and internal aluminum fins are visible right through the shroud!
 */
export function getGpuShroudCutoutGeometry(
  length: number,
  depth: number,
  fanCentersX: number[],
  fanRadius: number,
  thickness = 0.068
): THREE.BufferGeometry {
  const key = `gpushroud-${length.toFixed(3)}-${depth.toFixed(3)}-${fanCentersX
    .map((c) => c.toFixed(2))
    .join('_')}-${fanRadius.toFixed(3)}-${thickness.toFixed(3)}`;
  const hit = gpuShroudCutoutCache.get(key);
  if (hit) return hit;

  const hw = length / 2;
  const hd = depth / 2;
  const r = 0.05;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const safeHoleR = Math.min(fanRadius * 0.99, hd - 0.03);
  for (const cx of fanCentersX) {
    const localX = cx - length / 2;
    if (Math.abs(localX) + safeHoleR < hw - 0.015) {
      const hole = new THREE.Path();
      hole.absarc(localX, 0, safeHoleR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const bevel = 0.01;
  const extrudeDepth = Math.max(0.02, thickness - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 28,
  });
  geo.translate(0, 0, -extrudeDepth / 2);
  // Rotate from XY plane to XZ plane so extrusion lies along Y
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();

  gpuShroudCutoutCache.set(key, geo);
  return geo;
}

/**
 * Sculpted swept sickle-profile axial fan blade geometry (much more realistic
 * than flat rectangular strips, with smooth curved leading & trailing edges).
 */
export function getSweptFanBladeGeometry(radius: number): THREE.BufferGeometry {
  const key = `blade-v2-${radius.toFixed(3)}`;
  const hit = fanBladeCache.get(key);
  if (hit) return hit;

  const len = radius * 0.72;
  const chord = radius * 0.31;

  const shape = new THREE.Shape();
  shape.moveTo(0, -chord * 0.28);
  shape.bezierCurveTo(
    len * 0.3,
    -chord * 0.56,
    len * 0.72,
    -chord * 0.52,
    len,
    -chord * 0.08
  );
  shape.quadraticCurveTo(len * 1.04, chord * 0.18, len * 0.94, chord * 0.38);
  shape.bezierCurveTo(
    len * 0.62,
    chord * 0.52,
    len * 0.28,
    chord * 0.42,
    0,
    chord * 0.26
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.011, radius * 0.036),
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 12,
  });

  // Aerodynamic twist along blade span (X axis) so blades catch light clearly while spinning!
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const frac = Math.max(0, Math.min(1, x / len));
    const twist = 0.62 - frac * 0.26;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);
    const ny = y * cosT - z * sinT;
    const nz = y * sinT + z * cosT;
    const cup = Math.sin(frac * Math.PI) * radius * 0.036;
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

/**
 * Rear steel case panel extruded with a TRUE circular airflow aperture punched
 * straight through X at the rear exhaust fan's exact (localZ, localY) coordinate!
 * Lets you see the real spinning 9-blade rear fan right through the exterior hex grille.
 */
export function getRearWallWithFanCutoutGeometry(
  widthZ: number,
  heightY: number,
  thicknessX: number,
  holeLocalZ: number,
  holeLocalY: number,
  holeRadius: number
): THREE.BufferGeometry {
  const key = `rearwall-${widthZ.toFixed(3)}-${heightY.toFixed(3)}-${thicknessX.toFixed(3)}-${holeLocalZ.toFixed(3)}-${holeLocalY.toFixed(3)}-${holeRadius.toFixed(3)}`;
  const hit = rearWallCutoutCache.get(key);
  if (hit) return hit;

  const hw = widthZ / 2;
  const hh = heightY / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  // Safely clamp circular hole strictly inside the rear wall perimeter
  const safeR = Math.min(
    holeRadius,
    hw - Math.abs(holeLocalZ) - 0.04,
    hh - Math.abs(holeLocalY) - 0.04
  );
  if (safeR > 0.15) {
    const hole = new THREE.Path();
    // Shape X will map to -Z (or +Z) after rotateY(Math.PI / 2):
    // rotateY(Math.PI / 2) sends (x, y, z) -> (z, y, -x), so to place hole at world +holeLocalZ we set shapeX = -holeLocalZ!
    hole.absarc(-holeLocalZ, holeLocalY, safeR, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thicknessX,
    bevelEnabled: false,
    curveSegments: 32,
  });
  // Normalize UVs strictly to [0..1] across widthZ x heightY so satin steel grain matches all other panels 1:1
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / widthZ, (pos.getY(i) + hh) / heightY);
  }
  uv.needsUpdate = true;
  geo.translate(0, 0, -thicknessX / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();

  rearWallCutoutCache.set(key, geo);
  return geo;
}
