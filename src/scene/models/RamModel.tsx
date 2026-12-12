import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RamComponent, RgbMode } from '../../types/hardware';
import { getBrushedMetalPBR } from '../textures';
import { getRoundedBoxGeometry } from './geometryUtils';
import { updateRgbMaterial } from './rgbUtils';

interface RamModelProps {
  ram: RamComponent;
  rgbMode: RgbMode;
  inspectMode?: boolean;
}

export const RamModel: React.FC<RamModelProps> = ({ ram, rgbMode, inspectMode = false }) => {
  const height = Math.max(0.32, ram.heightMm / 100);
  const length = 1.33;
  const thickness = 0.044;
  const brushedPbr = useMemo(
    () => getBrushedMetalPBR(ram.heatspreaderColor, true),
    [ram.heatspreaderColor]
  );

  const heatspreaderGeo = useMemo(
    () => getRoundedBoxGeometry(thickness, length, height, 0.008, 2),
    [thickness, length, height]
  );
  const diffuserGeo = useMemo(
    () => getRoundedBoxGeometry(thickness * 0.88, length * 0.96, 0.054, 0.008, 2),
    [thickness, length]
  );

  const rgbMats = useRef<Array<THREE.MeshStandardMaterial | null>>([]);

  useFrame((state) => {
    if (!ram.hasRgb) return;
    rgbMats.current.forEach((mat, idx) => {
      updateRgbMaterial(mat, rgbMode, state.clock.elapsedTime, idx * 0.14, 2.25);
    });
  });

  const slotOffsets = useMemo(() => {
    const step = 0.088;
    if (ram.sticks === 1) return [0];
    if (ram.sticks === 2) return [-step * 0.5, step * 1.5];
    return [-step * 1.5, -step * 0.5, step * 0.5, step * 1.5];
  }, [ram.sticks]);

  return (
    <group
      scale={inspectMode ? 2.0 : 1.0}
      position={inspectMode ? [0, 0, -height / 2] : [0, 0, 0]}
    >
      {slotOffsets.map((xPos, idx) => (
        <group key={idx} position={[xPos, 0, 0]}>
          {/* Gold bottom DIMM edge contacts */}
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.016, length * 0.94, 0.05]} />
            <meshStandardMaterial color="#e0b54a" metalness={0.96} roughness={0.18} />
          </mesh>

          {/* Sculpted Beveled Anodized Aluminum Heatspreader (Sobel NormalMap + Clearcoat) */}
          <mesh
            geometry={heatspreaderGeo}
            position={[0, 0, height * 0.5 + 0.03]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={brushedPbr.map}
              normalMap={brushedPbr.normalMap}
              normalScale={new THREE.Vector2(0.6, 0.6)}
              roughnessMap={brushedPbr.roughnessMap}
              metalness={0.88}
              roughness={0.38}
              clearcoat={0.28}
              clearcoatRoughness={0.28}
            />
          </mesh>

          {/* Side brushed metallic accent fin */}
          <mesh position={[thickness * 0.51, 0, height * 0.52]}>
            <boxGeometry args={[0.008, length * 0.72, height * 0.34]} />
            <meshStandardMaterial color="#7a8292" metalness={0.94} roughness={0.2} />
          </mesh>

          {/* Frosted Acrylic RGB Diffuser or Stealth Top Bar */}
          {ram.hasRgb ? (
            <mesh geometry={diffuserGeo} position={[0, 0, height + 0.055]}>
              <meshPhysicalMaterial
                ref={(el) => {
                  rgbMats.current[idx] = el;
                }}
                color="#f4f6fa"
                emissive="#ffffff"
                emissiveIntensity={rgbMode === 'off' ? 0 : 2.0}
                roughness={0.18}
                clearcoat={0.85}
                clearcoatRoughness={0.14}
                toneMapped={false}
              />
            </mesh>
          ) : (
            <mesh position={[0, 0, height + 0.04]}>
              <boxGeometry args={[thickness * 0.94, length * 0.98, 0.024]} />
              <meshStandardMaterial color="#383c46" metalness={0.88} roughness={0.24} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
};
