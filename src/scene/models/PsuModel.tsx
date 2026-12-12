import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PsuComponent } from '../../types/hardware';
import {
  getBraidedCablePBR,
  getHoneycombMeshPBR,
  getPowderCoatPBR,
  getPsuBadgeTexture,
} from '../textures';
import { getRoundedBoxGeometry, getSweptFanBladeGeometry } from './geometryUtils';

interface PsuModelProps {
  psu: PsuComponent;
  fansSpinning: boolean;
  inspectMode?: boolean;
}

export const PsuModel: React.FC<PsuModelProps> = ({ psu, fansSpinning, inspectMode = false }) => {
  const len = psu.lengthMm / 100;
  const h = 0.86;
  const w = 1.5;

  const meshPbr = useMemo(() => getHoneycombMeshPBR(true), []);
  const powderPbr = useMemo(() => getPowderCoatPBR(psu.color), [psu.color]);
  const braidPbr = useMemo(() => getBraidedCablePBR('#14161a'), []);
  const badgeTex = useMemo(
    () => getPsuBadgeTexture(psu.brand, psu.wattage, psu.efficiency),
    [psu.brand, psu.wattage, psu.efficiency]
  );

  const chassisGeo = useMemo(() => getRoundedBoxGeometry(len, h, w, 0.028, 3), [len, h, w]);
  const bladeGeo = useMemo(() => getSweptFanBladeGeometry(0.56), []);

  const fanRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (fansSpinning && fanRef.current) {
      fanRef.current.rotation.y -= delta * 7.5;
    }
  });

  const cableGeos = useMemo(() => {
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(len / 2, 0.1, -0.35),
        new THREE.Vector3(len / 2 + 0.35, 0.14, -0.42),
        new THREE.Vector3(len / 2 + 0.62, 0.36, -0.52),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(len / 2, -0.04, -0.15),
        new THREE.Vector3(len / 2 + 0.38, -0.02, -0.22),
        new THREE.Vector3(len / 2 + 0.66, 0.24, -0.32),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(len / 2, -0.12, 0.12),
        new THREE.Vector3(len / 2 + 0.42, -0.1, 0.18),
        new THREE.Vector3(len / 2 + 0.65, 0.16, 0.25),
      ]),
    ];
    return curves.map((c) => new THREE.TubeGeometry(c, 20, 0.042, 10, false));
  }, [len]);

  // Lock PSU badge plane strictly to 1536 / 660 (2.327) aspect ratio so wattage text NEVER stretches!
  const badgeAspect = 1536 / 660;
  const maxBadgeW = len * 0.84;
  const maxBadgeH = h * 0.74;
  const badgeW = Math.min(maxBadgeW, maxBadgeH * badgeAspect);
  const badgeH = badgeW / badgeAspect;

  return (
    <group scale={inspectMode ? 1.55 : 1.0}>
      {/* Beveled Powder-Coated Steel Chassis (Sobel NormalMap) */}
      <mesh geometry={chassisGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={powderPbr.map}
          normalMap={powderPbr.normalMap}
          normalScale={new THREE.Vector2(0.55, 0.55)}
          roughnessMap={powderPbr.roughnessMap}
          metalness={0.6}
          roughness={0.52}
          clearcoat={0.14}
        />
      </mesh>

      {/* Top Fan Intake Grille (1K Sobel NormalMap Honeycomb) + Sculpted Spinning Fan */}
      <mesh position={[0, h / 2 + 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[len * 0.84, w * 0.84]} />
        <meshStandardMaterial
          map={meshPbr.map}
          normalMap={meshPbr.normalMap}
          normalScale={new THREE.Vector2(0.95, 0.95)}
          roughnessMap={meshPbr.roughnessMap}
          metalness={0.74}
          roughness={0.52}
        />
      </mesh>
      <group ref={fanRef} position={[0, h / 2 - 0.03, 0]}>
        <mesh>
          <cylinderGeometry args={[0.16, 0.16, 0.04, 22]} />
          <meshStandardMaterial color="#1f2228" metalness={0.72} roughness={0.32} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
            <mesh geometry={bladeGeo} position={[0.14, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#252830" metalness={0.35} roughness={0.46} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Crisp 1.5K Side Wattage & Efficiency Spec Label (exact 1:1 pixel proportion) */}
      <mesh position={[0, 0, w / 2 + 0.005]}>
        <planeGeometry args={[badgeW, badgeH]} />
        <meshPhysicalMaterial
          map={badgeTex}
          roughness={0.34}
          metalness={0.22}
          clearcoat={0.25}
        />
      </mesh>

      {/* Rear Exhaust Honeycomb + AC Power Inlet + Rocker Switch */}
      <group position={[-len / 2 - 0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[w * 0.9, h * 0.84]} />
          <meshStandardMaterial
            map={meshPbr.map}
            normalMap={meshPbr.normalMap}
            normalScale={new THREE.Vector2(0.95, 0.95)}
            roughnessMap={meshPbr.roughnessMap}
            metalness={0.7}
            roughness={0.52}
          />
        </mesh>
        <mesh position={[-0.4, -0.1, 0.015]}>
          <boxGeometry args={[0.28, 0.22, 0.03]} />
          <meshStandardMaterial color="#0b0c0e" roughness={0.7} />
        </mesh>
        <mesh position={[-0.08, -0.1, 0.018]}>
          <boxGeometry args={[0.14, 0.2, 0.035]} />
          <meshStandardMaterial color="#181a1e" roughness={0.55} />
        </mesh>
      </group>

      {/* Modular Connector Bank */}
      <group position={[len / 2 + 0.005, 0, 0]}>
        {[-0.42, -0.14, 0.14, 0.42].map((mz, idx) => (
          <mesh key={idx} position={[0, 0.12, mz]}>
            <boxGeometry args={[0.04, 0.16, 0.2]} />
            <meshStandardMaterial color="#0b0c0f" roughness={0.65} />
          </mesh>
        ))}
        {[-0.32, 0, 0.32].map((mz, idx) => (
          <mesh key={`b-${idx}`} position={[0, -0.14, mz]}>
            <boxGeometry args={[0.04, 0.18, 0.22]} />
            <meshStandardMaterial color="#0b0c0f" roughness={0.65} />
          </mesh>
        ))}
      </group>

      {/* Woven Braided Power Cables shown in standalone Inspect Mode only (inside PC, PCAssembly routes full end-to-end cables) */}
      {inspectMode &&
        cableGeos.map((geo, i) => (
          <mesh key={i} geometry={geo}>
            <meshStandardMaterial
              map={braidPbr.map}
              normalMap={braidPbr.normalMap}
              normalScale={new THREE.Vector2(0.9, 0.9)}
              roughnessMap={braidPbr.roughnessMap}
              metalness={0.16}
              roughness={0.86}
            />
          </mesh>
        ))}
    </group>
  );
};
