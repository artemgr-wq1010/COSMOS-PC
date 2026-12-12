import React, { useMemo } from 'react';
import * as THREE from 'three';
import { CpuComponent } from '../../types/hardware';
import { getCpuIhsPBR, getCpuUndersidePBR } from '../textures';
import { getRoundedBoxGeometry } from './geometryUtils';

interface CpuModelProps {
  cpu: CpuComponent;
  inspectMode?: boolean;
}

/** Extruded notched AM5 IHS shape ("octopus" cutouts) */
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

export const CpuModel: React.FC<CpuModelProps> = ({ cpu, inspectMode = false }) => {
  const scale = inspectMode ? 3.4 : 1.0;

  const isRectangular = cpu.socket === 'LGA1700' || cpu.socket === 'LGA1851';
  const isAm5 = cpu.socket === 'AM5';
  const pcbW = isRectangular ? 0.38 : cpu.socket === 'LGA1200' ? 0.38 : 0.41;
  const pcbH = isRectangular ? 0.46 : cpu.socket === 'LGA1200' ? 0.38 : 0.41;
  const pcbThickness = 0.022;
  const ihsThickness = 0.036;

  const ihsPbr = useMemo(
    () =>
      getCpuIhsPBR(
        cpu.engravingLines,
        cpu.brand,
        isAm5 ? 1.0 : (pcbW * 0.75) / (pcbH * 0.77)
      ),
    [cpu.engravingLines, cpu.brand, isAm5, pcbW, pcbH]
  );
  const undersidePbr = useMemo(() => getCpuUndersidePBR(cpu.socket), [cpu.socket]);

  const am5Geo = useMemo(
    () => (isAm5 ? createAm5IhsGeometry(pcbW * 0.9, pcbH * 0.9, ihsThickness) : null),
    [isAm5, pcbW, pcbH, ihsThickness]
  );

  const ihsCapGeo = useMemo(
    () => getRoundedBoxGeometry(pcbW * 0.8, pcbH * 0.82, ihsThickness * 0.72, 0.009, 3),
    [pcbW, pcbH, ihsThickness]
  );
  const ihsLipGeo = useMemo(
    () => getRoundedBoxGeometry(pcbW * 0.88, pcbH * 0.88, ihsThickness * 0.48, 0.007, 2),
    [pcbW, pcbH, ihsThickness]
  );

  const pcbColor = cpu.brand === 'AMD' ? '#0f4c38' : '#0f4158';

  return (
    <group scale={scale}>
      {/* === 1. Multi-Layer Fiberglass Substrate PCB with Clearcoat Solder Mask === */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[pcbW, pcbH, pcbThickness]} />
        <meshPhysicalMaterial
          color={pcbColor}
          metalness={0.24}
          roughness={0.44}
          clearcoat={0.45}
          clearcoatRoughness={0.28}
        />
      </mesh>

      {/* Gold Pin-1 Corner Alignment Triangle */}
      <mesh position={[-pcbW * 0.43, -pcbH * 0.43, pcbThickness * 0.52]}>
        <boxGeometry args={[0.032, 0.032, 0.004]} />
        <meshStandardMaterial color="#e8bf50" metalness={0.96} roughness={0.16} />
      </mesh>

      {/* === 2. Satin Nickel-Plated IHS with 1K Sobel NormalMap Laser Engraving === */}
      {isAm5 && am5Geo ? (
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
              roughness={0.48}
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
      ) : (
        <group position={[0, 0, pcbThickness * 0.5 + ihsThickness * 0.5]}>
          <mesh geometry={ihsLipGeo} position={[0, 0, -ihsThickness * 0.26]} castShadow>
            <meshPhysicalMaterial color="#c4cbd6" metalness={0.95} roughness={0.2} />
          </mesh>
          <mesh
            geometry={ihsCapGeo}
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
            <planeGeometry args={[pcbW * 0.75, pcbH * 0.77]} />
            <meshPhysicalMaterial
              map={ihsPbr.map}
              normalMap={ihsPbr.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              roughnessMap={ihsPbr.roughnessMap}
              metalness={0.9}
              roughness={0.48}
            />
          </mesh>
        </group>
      )}

      {/* === 3. Underside 1K Sobel NormalMap Gold LGA Contact Pads / AM4 Pin Grid === */}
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
      {cpu.socket === 'AM4' && (
        <mesh position={[0, 0, -pcbThickness * 0.68]}>
          <boxGeometry args={[pcbW * 0.86, pcbH * 0.86, 0.014]} />
          <meshStandardMaterial color="#e0b54c" metalness={0.96} roughness={0.22} />
        </mesh>
      )}
    </group>
  );
};
