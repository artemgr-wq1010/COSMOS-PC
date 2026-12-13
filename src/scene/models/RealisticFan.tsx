import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RgbMode } from '../../types/hardware';
import { getHollowFanFrameGeometry, getSweptFanBladeGeometry } from './geometryUtils';
import { updateRgbMaterial } from './rgbUtils';

export interface RealisticFanProps {
  size?: number;
  depth?: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  spinning: boolean;
  rgbMode: RgbMode;
  hasRgb?: boolean;
  frameColor?: string;
  bladeColor?: string;
  phase?: number;
  speed?: number;
  bladeCount?: number;
}

/**
 * Photorealistic see-through 3D PC Fan:
 * - True hollow extruded square frame with beveled circular bore (zero solid black disc!)
 * - 4 corner rubber anti-vibration pads + 4 metallic mounting screws
 * - 4 rear stator support struts + central motor stator housing
 * - Spinning 9-blade aerodynamic swept rotor with brushed aluminum center hub cap
 * - Dual-zone RGB diffuser ring (outer bezel + optional subtle center ring)
 */
export const RealisticFan: React.FC<RealisticFanProps> = ({
  size = 1.06,
  depth = 0.2,
  position,
  rotation = [0, 0, 0],
  spinning,
  rgbMode,
  hasRgb = true,
  frameColor = '#15181e',
  bladeColor = '#282d37',
  phase = 0,
  speed = 10.5,
  bladeCount = 9,
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  const outerRgbRef = useRef<THREE.MeshStandardMaterial>(null);
  const innerRgbRef = useRef<THREE.MeshStandardMaterial>(null);

  const radius = size * 0.435;
  const frameGeo = useMemo(() => getHollowFanFrameGeometry(size, depth, 0.445), [size, depth]);
  const bladeGeo = useMemo(() => getSweptFanBladeGeometry(radius), [radius]);

  const blades = useMemo(
    () => Array.from({ length: bladeCount }, (_, i) => (i / bladeCount) * Math.PI * 2),
    [bladeCount]
  );

  const cornerOffset = size * 0.42;
  const corners: [number, number][] = [
    [-cornerOffset, -cornerOffset],
    [cornerOffset, -cornerOffset],
    [-cornerOffset, cornerOffset],
    [cornerOffset, cornerOffset],
  ];

  useFrame((state, delta) => {
    if (spinning && rotorRef.current) {
      rotorRef.current.rotation.z -= delta * speed;
    }
    if (hasRgb) {
      if (outerRgbRef.current) {
        updateRgbMaterial(outerRgbRef.current, rgbMode, state.clock.elapsedTime, phase, 1.8);
      }
      if (innerRgbRef.current) {
        updateRgbMaterial(innerRgbRef.current, rgbMode, state.clock.elapsedTime, phase + 0.12, 1.45);
      }
    }
  });

  const rgbActive = hasRgb && rgbMode !== 'off';

  return (
    <group position={position} rotation={rotation}>
      {/* 1. True Hollow Extruded Fan Housing (open circular airflow tunnel!) */}
      <mesh geometry={frameGeo} castShadow receiveShadow>
        <meshStandardMaterial color={frameColor} metalness={0.34} roughness={0.46} />
      </mesh>

      {/* 2. Corner Anti-Vibration Rubber Pads & Brushed Mounting Screws */}
      {corners.map(([cx, cy], idx) => (
        <group key={idx} position={[cx, cy, 0]}>
          {/* Rubber damper pad */}
          <mesh>
            <boxGeometry args={[size * 0.12, size * 0.12, depth + 0.012]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.08} roughness={0.88} />
          </mesh>
          {/* Metallic Phillips mounting screw head (front face) */}
          <mesh position={[0, 0, depth * 0.5 + 0.008]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[size * 0.032, size * 0.032, 0.012, 14]} />
            <meshStandardMaterial color="#b4bcc8" metalness={0.94} roughness={0.22} />
          </mesh>
        </group>
      ))}

      {/* 3. Rear Structural Stator Struts + Rear Motor Hub Cap (visible through spinning blades!) */}
      <group position={[0, 0, -depth * 0.36]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.27, radius * 0.27, 0.032, 24]} />
          <meshStandardMaterial color="#181b22" metalness={0.55} roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((s) => (
          <group key={s} rotation={[0, 0, (s / 4) * Math.PI * 2 + 0.38]}>
            <mesh position={[radius * 0.58, 0, 0]} rotation={[0, 0, 0.14]}>
              <boxGeometry args={[radius * 0.78, size * 0.028, 0.022]} />
              <meshStandardMaterial color="#181b22" metalness={0.45} roughness={0.48} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4. Frosted Outer RGB Halo Diffuser Ring */}
      {hasRgb && (
        <mesh position={[0, 0, depth * 0.49]}>
          <torusGeometry args={[radius * 1.005, size * 0.017, 14, 44]} />
          <meshStandardMaterial
            ref={outerRgbRef}
            color={rgbActive ? '#ffffff' : '#2c313b'}
            emissive="#ffffff"
            emissiveIntensity={rgbActive ? 1.65 : 0}
            roughness={0.25}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* 5. Open-Air Spinning 9-Blade Rotor Assembly */}
      <group ref={rotorRef} position={[0, 0, depth * 0.08]}>
        {/* Rotor motor hub barrel */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[radius * 0.27, radius * 0.285, depth * 0.56, 28]} />
          <meshStandardMaterial color={bladeColor} metalness={0.46} roughness={0.34} />
        </mesh>
        {/* Concentric spun-aluminum center hub medallion (catches specular studio highlights!) */}
        <mesh position={[0, 0, depth * 0.285]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.21, radius * 0.21, 0.012, 28]} />
          <meshStandardMaterial color="#adb6c6" metalness={0.95} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, depth * 0.294]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.08, radius * 0.08, 0.008, 20]} />
          <meshStandardMaterial color="#1b1f27" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Optional subtle inner hub RGB ring */}
        {hasRgb && (
          <mesh position={[0, 0, depth * 0.275]}>
            <torusGeometry args={[radius * 0.245, size * 0.008, 10, 28]} />
            <meshStandardMaterial
              ref={innerRgbRef}
              color={rgbActive ? '#ffffff' : '#323844'}
              emissive="#ffffff"
              emissiveIntensity={rgbActive ? 1.35 : 0}
              toneMapped={false}
            />
          </mesh>
        )}
        {/* 9 Sculpted Aerodynamic Swept Blades (clear metallic-satin edge contrast so spin is unmistakable!) */}
        {blades.map((angle, idx) => (
          <group key={idx} rotation={[0, 0, angle]}>
            <mesh geometry={bladeGeo} position={[radius * 0.23, 0, 0]} castShadow>
              <meshPhysicalMaterial
                color={bladeColor}
                metalness={0.38}
                roughness={0.34}
                clearcoat={0.28}
                clearcoatRoughness={0.26}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};
