import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CpuComponent } from '../../types/hardware';
import { getCpuIhsPBR, getCpuUndersidePBR } from '../textures';
import { getRoundedBoxGeometry } from './geometryUtils';

interface CpuModelProps {
  cpu: CpuComponent;
  inspectMode?: boolean;
}

/** Extruded notched AM5 IHS shape ("octopus" 8-cutout heatspreader) */
function createAm5IhsGeometry(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const n = w * 0.13;
  const s = w * 0.14;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + s, -hh);
  shape.lineTo(-s * 0.5, -hh);
  shape.lineTo(-s * 0.5, -hh + n);
  shape.lineTo(s * 0.5, -hh + n);
  shape.lineTo(s * 0.5, -hh);
  shape.lineTo(hw - s, -hh);
  shape.lineTo(hw - s, -hh + n);
  shape.lineTo(hw, -hh + n);
  shape.lineTo(hw, -s * 0.5);
  shape.lineTo(hw - n, -s * 0.5);
  shape.lineTo(hw - n, s * 0.5);
  shape.lineTo(hw, s * 0.5);
  shape.lineTo(hw, hh - n);
  shape.lineTo(hw - s, hh - n);
  shape.lineTo(hw - s, hh);
  shape.lineTo(s * 0.5, hh);
  shape.lineTo(s * 0.5, hh - n);
  shape.lineTo(-s * 0.5, hh - n);
  shape.lineTo(-s * 0.5, hh);
  shape.lineTo(-hw + s, hh);
  shape.lineTo(-hw + s, hh - n);
  shape.lineTo(-hw, hh - n);
  shape.lineTo(-hw, s * 0.5);
  shape.lineTo(-hw + n, s * 0.5);
  shape.lineTo(-hw + n, -s * 0.5);
  shape.lineTo(-hw, -s * 0.5);
  shape.lineTo(-hw, -hh + n);
  shape.lineTo(-hw + s, -hh + n);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 3,
  });
  geo.center();
  return geo;
}

/** Real 3D protruding gold PGA pin field for AMD AM4 CPUs (1 draw call via InstancedMesh!) */
const Am4GoldPins: React.FC<{ pcbW: number; pcbH: number; pcbThickness: number }> = ({
  pcbW,
  pcbH,
  pcbThickness,
}) => {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const grid = 21; // 21x21 perimeter matrix with authentic AM4 central void & corner keyways

  const pinCoords = useMemo(() => {
    const pts: [number, number][] = [];
    const spanX = pcbW * 0.84;
    const spanY = pcbH * 0.84;
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        // Skip authentic central capacitor square cutout
        if (r >= 7 && r <= 13 && c >= 7 && c <= 13) continue;
        // Skip Pin-1 corner keyway triangle
        if (r <= 1 && c <= 1) continue;
        if (r >= grid - 2 && c >= grid - 2) continue;
        const x = ((c / (grid - 1)) - 0.5) * spanX;
        const y = ((r / (grid - 1)) - 0.5) * spanY;
        pts.push([x, y]);
      }
    }
    return pts;
  }, [pcbW, pcbH]);

  useEffect(() => {
    const inst = instRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    dummy.rotation.set(Math.PI / 2, 0, 0);
    pinCoords.forEach(([x, y], i) => {
      dummy.position.set(x, y, -pcbThickness * 0.5 - 0.015);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
  }, [pinCoords, pcbThickness]);

  return (
    <instancedMesh ref={instRef} args={[undefined, undefined, pinCoords.length]}>
      <cylinderGeometry args={[0.0042, 0.0036, 0.028, 6]} />
      <meshStandardMaterial color="#e6be4c" metalness={0.97} roughness={0.18} />
    </instancedMesh>
  );
};

export const CpuModel: React.FC<CpuModelProps> = ({ cpu, inspectMode = false }) => {
  const scale = inspectMode ? 3.4 : 1.0;

  const isRectangular = cpu.socket === 'LGA1700' || cpu.socket === 'LGA1851';
  const isAm5 = cpu.socket === 'AM5';
  const isAm4 = cpu.socket === 'AM4';

  const pcbW = isRectangular ? 0.375 : cpu.socket === 'LGA1200' ? 0.375 : 0.41;
  const pcbH = isRectangular ? 0.46 : cpu.socket === 'LGA1200' ? 0.375 : 0.41;
  const pcbThickness = 0.022;
  const ihsThickness = isAm4 ? 0.032 : 0.036;

  const ihsAspect = isAm5
    ? 1.0
    : isAm4
      ? 1.0
      : (pcbW * 0.72) / (pcbH * 0.78);

  const ihsPbr = useMemo(
    () => getCpuIhsPBR(cpu.engravingLines, cpu.brand, ihsAspect, cpu.socket),
    [cpu.engravingLines, cpu.brand, ihsAspect, cpu.socket]
  );
  const undersidePbr = useMemo(() => getCpuUndersidePBR(cpu.socket), [cpu.socket]);

  const am5Geo = useMemo(
    () => (isAm5 ? createAm5IhsGeometry(pcbW * 0.9, pcbH * 0.9, ihsThickness) : null),
    [isAm5, pcbW, pcbH, ihsThickness]
  );

  // Authentic AM4 single-piece full-coverage flat square IHS (NO Intel side wings!)
  const am4IhsGeo = useMemo(
    () => getRoundedBoxGeometry(pcbW * 0.91, pcbH * 0.91, ihsThickness, 0.011, 3),
    [pcbW, pcbH, ihsThickness]
  );

  // Authentic Intel LGA two-tier stepped wing-ear IHS
  const intelCapGeo = useMemo(
    () => getRoundedBoxGeometry(pcbW * 0.74, pcbH * 0.82, ihsThickness * 0.72, 0.009, 3),
    [pcbW, pcbH, ihsThickness]
  );
  const intelWingLipGeo = useMemo(
    () => getRoundedBoxGeometry(pcbW * 0.88, pcbH * 0.54, ihsThickness * 0.42, 0.007, 2),
    [pcbW, pcbH, ihsThickness]
  );

  const pcbColor = isAm4 ? '#0c593c' : isAm5 ? '#0f4c38' : '#0c435c';

  return (
    <group scale={scale}>
      {/* === 1. Multi-Layer Fiberglass Substrate PCB === */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[pcbW, pcbH, pcbThickness]} />
        <meshPhysicalMaterial
          color={pcbColor}
          metalness={0.22}
          roughness={0.44}
          clearcoat={0.45}
          clearcoatRoughness={0.28}
        />
      </mesh>

      {/* Gold Pin-1 Corner Alignment Triangle on PCB */}
      <mesh position={[-pcbW * 0.44, -pcbH * 0.44, pcbThickness * 0.52]}>
        <boxGeometry args={[0.028, 0.028, 0.004]} />
        <meshStandardMaterial color="#e8bf50" metalness={0.96} roughness={0.16} />
      </mesh>

      {/* === 2. Socket-Accurate Nickel-Plated IHS === */}
      {isAm5 && am5Geo ? (
        /* AMD AM5: Signature 8-Notch "Octopus" IHS with Exposed Ceramic SMD Capacitors */
        <group position={[0, 0, pcbThickness * 0.5 + ihsThickness * 0.48]}>
          <mesh geometry={am5Geo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#d1d7e1"
              metalness={0.95}
              roughness={0.18}
              clearcoat={0.22}
              clearcoatRoughness={0.24}
            />
          </mesh>
          <mesh position={[0, 0, ihsThickness * 0.5 + 0.0095]}>
            <planeGeometry args={[pcbW * 0.68, pcbH * 0.68]} />
            <meshPhysicalMaterial
              map={ihsPbr.map}
              normalMap={ihsPbr.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              roughnessMap={ihsPbr.roughnessMap}
              metalness={0.9}
              roughness={0.46}
              clearcoat={0.15}
            />
          </mesh>
          {[
            [-pcbW * 0.42, 0],
            [pcbW * 0.42, 0],
            [0, -pcbH * 0.42],
            [0, pcbH * 0.42],
            [-pcbW * 0.34, -pcbH * 0.36],
            [pcbW * 0.34, -pcbH * 0.36],
            [-pcbW * 0.34, pcbH * 0.36],
            [pcbW * 0.34, pcbH * 0.36],
          ].map(([cx, cy], idx) => (
            <mesh key={idx} position={[cx, cy, -ihsThickness * 0.25]}>
              <boxGeometry args={[0.024, 0.014, 0.012]} />
              <meshStandardMaterial color="#b48a46" metalness={0.82} roughness={0.28} />
            </mesh>
          ))}
        </group>
      ) : isAm4 ? (
        /* AMD AM4: Authentic Single-Piece Full-Coverage Flat Square Ryzen IHS (ZERO Intel Side Wings!) */
        <group position={[0, 0, pcbThickness * 0.5 + ihsThickness * 0.48]}>
          <mesh geometry={am4IhsGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              color="#d5dbe4"
              metalness={0.94}
              roughness={0.22}
              clearcoat={0.18}
              clearcoatRoughness={0.28}
            />
          </mesh>
          {/* Full-surface bold RYZEN laser engraving plate */}
          <mesh position={[0, 0, ihsThickness * 0.5 + 0.001]}>
            <planeGeometry args={[pcbW * 0.86, pcbH * 0.86]} />
            <meshPhysicalMaterial
              map={ihsPbr.map}
              normalMap={ihsPbr.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              roughnessMap={ihsPbr.roughnessMap}
              metalness={0.88}
              roughness={0.44}
            />
          </mesh>
        </group>
      ) : (
        /* Intel LGA1200 / LGA1700 / LGA1851: Iconic 2-Tier Stepped IHS with Side ILM Retention Wings */
        <group position={[0, 0, pcbThickness * 0.5 + ihsThickness * 0.5]}>
          {/* Lower wide side ILM retention wings ("ears") */}
          <mesh geometry={intelWingLipGeo} position={[0, 0, -ihsThickness * 0.28]} castShadow>
            <meshPhysicalMaterial color="#c4cbd6" metalness={0.95} roughness={0.2} />
          </mesh>
          {/* Raised narrower beveled top cap */}
          <mesh
            geometry={intelCapGeo}
            position={[0, 0, ihsThickness * 0.14]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#d5dbe5"
              metalness={0.95}
              roughness={0.18}
              clearcoat={0.22}
              clearcoatRoughness={0.24}
            />
          </mesh>
          <mesh position={[0, 0, ihsThickness * 0.51]}>
            <planeGeometry args={[pcbW * 0.7, pcbH * 0.78]} />
            <meshPhysicalMaterial
              map={ihsPbr.map}
              normalMap={ihsPbr.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              roughnessMap={ihsPbr.roughnessMap}
              metalness={0.9}
              roughness={0.46}
            />
          </mesh>
        </group>
      )}

      {/* === 3. Socket-Accurate Underside: Real 3D Gold PGA Pins for AM4 OR Flat LGA Pads for AM5/Intel === */}
      <mesh position={[0, 0, -pcbThickness * 0.51]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[pcbW * 0.96, pcbH * 0.96]} />
        <meshStandardMaterial
          map={undersidePbr.map}
          normalMap={undersidePbr.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          roughnessMap={undersidePbr.roughnessMap}
          metalness={0.92}
          roughness={0.42}
        />
      </mesh>
      {isAm4 && <Am4GoldPins pcbW={pcbW} pcbH={pcbH} pcbThickness={pcbThickness} />}
    </group>
  );
};
