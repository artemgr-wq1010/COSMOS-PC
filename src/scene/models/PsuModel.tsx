import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PsuComponent } from '../../types/hardware';
import {
  getBraidedCablePBR,
  getPowderCoatPBR,
  getPsuBadgeTexture,
  getRearPsuPlatePBR,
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

  const rearPsuPbr = useMemo(() => getRearPsuPlatePBR(), []);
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
      {/* Beveled Silky Satin Powder-Coated Steel Chassis (zero sparkle noise!) */}
      <mesh geometry={chassisGeo} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={powderPbr.map}
          normalMap={powderPbr.normalMap}
          normalScale={new THREE.Vector2(0.16, 0.16)}
          roughnessMap={powderPbr.roughnessMap}
          metalness={0.22}
          roughness={0.46}
          clearcoat={0.08}
        />
      </mesh>

      {/* Top Recessed Fan Bay + Visible Spinning 7-Blade Fan + Concentric Chrome Wire Finger Guard! */}
      <group position={[0, h / 2 + 0.004, 0]}>
        {/* Deep dark recessed intake chamber well */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[Math.min(len, w) * 0.42, 36]} />
          <meshStandardMaterial color="#050608" roughness={0.92} />
        </mesh>
        {/* Outer beveled fan intake trim ring */}
        <mesh position={[0, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.min(len, w) * 0.42, 0.018, 12, 40]} />
          <meshStandardMaterial color="#2a2f3a" metalness={0.82} roughness={0.32} />
        </mesh>
        {/* Visible Spinning 7-Blade PSU Fan mounted cleanly flush below chrome wire guard */}
        <group ref={fanRef} position={[0, 0.014, 0]}>
          <mesh>
            <cylinderGeometry args={[0.15, 0.15, 0.022, 24]} />
            <meshStandardMaterial color="#232833" metalness={0.78} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.105, 0.105, 0.006, 24]} />
            <meshStandardMaterial color="#b4bcc8" metalness={0.95} roughness={0.18} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
              <mesh
                geometry={bladeGeo}
                position={[0.13, 0, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                scale={[1, 0.42, 0.42]}
              >
                <meshPhysicalMaterial
                  color="#2a2f3a"
                  metalness={0.38}
                  roughness={0.36}
                  clearcoat={0.24}
                />
              </mesh>
            </group>
          ))}
        </group>
        {/* Low-Profile Concentric Chrome Wire Finger-Guard Rings + 4 Diagonal Struts (never clips case shrouds!) */}
        {[0.18, 0.29, 0.4, 0.51].map((r, idx) => (
          <mesh key={`wg-${idx}`} position={[0, 0.028, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * (Math.min(len, w) / 1.38), 0.0065, 8, 36]} />
            <meshStandardMaterial color="#b2bac6" metalness={0.95} roughness={0.2} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((d) => (
          <group key={`wgs-${d}`} rotation={[0, (d / 4) * Math.PI * 2 + Math.PI / 4, 0]}>
            <mesh position={[Math.min(len, w) * 0.24, 0.028, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.006, 0.006, Math.min(len, w) * 0.46, 8]} />
              <meshStandardMaterial color="#b2bac6" metalness={0.95} roughness={0.2} />
            </mesh>
          </group>
        ))}
        {/* 4 Corner Fan Grille Screws */}
        {[
          [-len * 0.36, -w * 0.36],
          [len * 0.36, -w * 0.36],
          [-len * 0.36, w * 0.36],
          [len * 0.36, w * 0.36],
        ].map(([sx, sz], i) => (
          <mesh key={`ps-${i}`} position={[sx, 0.012, sz]}>
            <cylinderGeometry args={[0.022, 0.022, 0.014, 12]} />
            <meshStandardMaterial color="#cfd5e0" metalness={0.95} roughness={0.18} />
          </mesh>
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

      {/* Rear 1.5K PBR Exhaust Honeycomb + 3D AC Power Inlet + Angled Rocker Switch */}
      <group position={[-len / 2 - 0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[w * 0.94, h * 0.9]} />
          <meshPhysicalMaterial
            map={rearPsuPbr.map}
            normalMap={rearPsuPbr.normalMap}
            normalScale={new THREE.Vector2(0.95, 0.95)}
            roughnessMap={rearPsuPbr.roughnessMap}
            metalness={0.82}
            roughness={0.4}
            clearcoat={0.14}
          />
        </mesh>
        {/* C14 3-Prong AC Power Inlet with Shiny Metallic Pins */}
        <group position={[-0.43, -0.02, 0.016]}>
          <mesh>
            <boxGeometry args={[0.25, 0.19, 0.024]} />
            <meshStandardMaterial color="#0b0c0e" roughness={0.7} />
          </mesh>
          {[-0.055, 0.055].map((px, i) => (
            <mesh key={i} position={[px, -0.028, 0.014]}>
              <boxGeometry args={[0.02, 0.042, 0.018]} />
              <meshStandardMaterial color="#d4dae4" metalness={0.95} roughness={0.18} />
            </mesh>
          ))}
          <mesh position={[0, 0.032, 0.014]}>
            <boxGeometry args={[0.02, 0.042, 0.018]} />
            <meshStandardMaterial color="#d4dae4" metalness={0.95} roughness={0.18} />
          </mesh>
        </group>
        {/* Angled Tactile I/O Rocker Switch */}
        <group position={[-0.2, -0.02, 0.016]}>
          <mesh>
            <boxGeometry args={[0.13, 0.19, 0.022]} />
            <meshStandardMaterial color="#101218" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.014]} rotation={[0.18, 0, 0]}>
            <boxGeometry args={[0.095, 0.145, 0.024]} />
            <meshStandardMaterial color="#232833" roughness={0.44} metalness={0.25} />
          </mesh>
          <mesh position={[0, 0.036, 0.028]}>
            <boxGeometry args={[0.046, 0.012, 0.004]} />
            <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
          </mesh>
        </group>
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
