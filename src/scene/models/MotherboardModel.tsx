import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MotherboardComponent, RgbMode } from '../../types/hardware';
import { GraphicsQuality } from '../../types/settings';
import { getBrushedMetalPBR, getMotherboardPcbPBR, getRearIoShieldPBR } from '../textures';
import { getRoundedBoxGeometry } from './geometryUtils';
import { updateRgbMaterial } from './rgbUtils';

interface MotherboardModelProps {
  motherboard: MotherboardComponent;
  rgbMode: RgbMode;
  quality?: GraphicsQuality;
  inspectMode?: boolean;
}

export function getMotherboardDimensions(formFactor: MotherboardComponent['formFactor']) {
  switch (formFactor) {
    case 'ITX':
      return { w: 1.7, h: 1.7 };
    case 'mATX':
      return { w: 2.44, h: 2.44 };
    case 'E-ATX':
      return { w: 2.72, h: 3.05 };
    case 'ATX':
    default:
      return { w: 2.44, h: 3.05 };
  }
}

export const MotherboardModel: React.FC<MotherboardModelProps> = ({
  motherboard,
  rgbMode,
  quality = 'ultra',
  inspectMode = false,
}) => {
  const { w, h } = getMotherboardDimensions(motherboard.formFactor);
  const pcbPbr = useMemo(
    () => getMotherboardPcbPBR(motherboard.pcbColor, w / h),
    [motherboard.pcbColor, w, h]
  );
  const metalPbr = useMemo(
    () => getBrushedMetalPBR(motherboard.heatsinkColor, true),
    [motherboard.heatsinkColor]
  );
  const rearIoPbr = useMemo(() => getRearIoShieldPBR(), []);

  const rgbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const smdInstRef = useRef<THREE.InstancedMesh>(null);

  useFrame((state) => {
    if (motherboard.hasRgb && rgbMatRef.current) {
      updateRgbMaterial(rgbMatRef.current, rgbMode, state.clock.elapsedTime, 0.35, 1.9);
    }
  });

  const isItx = motherboard.formFactor === 'ITX';
  const isEntry = motherboard.vrmTier === 'entry';
  const cpuSocketX = isItx ? -0.06 : -0.18;
  const cpuSocketY = isItx ? 0.06 : h * 0.21;
  const vrmScale =
    motherboard.vrmTier === 'flagship'
      ? 1.25
      : motherboard.vrmTier === 'high'
        ? 1.12
        : motherboard.vrmTier === 'mid'
          ? 0.96
          : 0.72;

  // Sculpted beveled aluminum heatsink geometries
  const ioShroudGeo = useMemo(
    () => getRoundedBoxGeometry(0.32, Math.min(1.18, h * (isItx ? 0.56 : 0.44)), 0.3, 0.022, 3),
    [h, isItx]
  );
  const vrmTopGeo = useMemo(
    () =>
      getRoundedBoxGeometry(
        isItx ? 0.72 : 0.92,
        (isItx ? 0.14 : 0.2) * vrmScale,
        (isItx ? 0.16 : 0.2) * vrmScale,
        0.018,
        3
      ),
    [vrmScale, isItx]
  );
  const m2HeatsinkGeo = useMemo(
    () => getRoundedBoxGeometry(0.88, 0.22, 0.054, 0.012, 2),
    []
  );
  const chipsetGeo = useMemo(
    () => getRoundedBoxGeometry(0.66, 0.58, 0.1, 0.02, 3),
    []
  );

  // Single-draw-call instanced micro-SMD resistors/capacitors/MOSFETs across the PCB
  const smdCount = quality === 'ultra' ? 120 : quality === 'high' ? 60 : 0;

  useEffect(() => {
    const inst = smdInstRef.current;
    if (!inst || smdCount === 0) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < smdCount; i++) {
      // Deterministic distribution clustered around realistic board zones
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const r2 = s2 - Math.floor(s2);

      const x = (r1 - 0.5) * (w - 0.3);
      const y = (r2 - 0.5) * (h - 0.3);
      dummy.position.set(x, y, 0.024);
      dummy.rotation.set(0, 0, i % 3 === 0 ? Math.PI / 2 : 0);
      const sc = 0.7 + (i % 4) * 0.25;
      dummy.scale.set(sc, sc * 0.65, 1);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [smdCount, w, h]);

  return (
    <group scale={inspectMode ? 1.15 : 1.0}>
      {/* === 1. Main 2K Multi-Layer PCB with Sobel NormalMap & Matte/Gloss Contrast === */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.032]} />
        <meshPhysicalMaterial
          map={pcbPbr.map}
          normalMap={pcbPbr.normalMap}
          normalScale={new THREE.Vector2(0.75, 0.75)}
          roughnessMap={pcbPbr.roughnessMap}
          metalness={0.36}
          roughness={0.68}
          clearcoat={0.2}
          clearcoatRoughness={0.48}
        />
      </mesh>

      {/* Instanced Micro-SMD Component Bank (1 draw call) */}
      {smdCount > 0 && (
        <instancedMesh ref={smdInstRef} args={[undefined, undefined, smdCount]} key={smdCount}>
          <boxGeometry args={[0.026, 0.016, 0.016]} />
          <meshStandardMaterial color="#b49b62" metalness={0.82} roughness={0.32} />
        </instancedMesh>
      )}

      {/* === 2. Rear I/O: Compact Exposed Silver Port Cans on Entry Boards vs Full Armor Shroud on Mid/High === */}
      <group position={[-w / 2 + 0.16, isItx ? 0.16 : h * 0.24, isEntry ? 0.12 : 0.16]}>
        {isEntry ? (
          /* Authentic Entry-Level Board: Bare Steel Port Cans without Full-Cover Plastic/Alu Shroud */
          <mesh castShadow>
            <boxGeometry args={[0.24, Math.min(1.06, h * (isItx ? 0.5 : 0.4)), 0.22]} />
            <meshStandardMaterial color="#b4bcc8" metalness={0.92} roughness={0.26} />
          </mesh>
        ) : (
          <mesh geometry={ioShroudGeo} castShadow>
            <meshPhysicalMaterial
              map={metalPbr.map}
              normalMap={metalPbr.normalMap}
              normalScale={new THREE.Vector2(0.42, 0.42)}
              roughnessMap={metalPbr.roughnessMap}
              metalness={0.76}
              roughness={0.44}
              clearcoat={0.12}
            />
          </mesh>
        )}
        {/* 2K PBR Integrated Rear I/O Port Shield Faceplate + Real 3D Gold SMA Jacks */}
        <mesh
          position={[-0.168, 0, 0]}
          rotation={[0, -Math.PI / 2, 0]}
        >
          <planeGeometry args={[0.28, Math.min(1.12, h * (isItx ? 0.52 : 0.42))]} />
          <meshPhysicalMaterial
            map={rearIoPbr.map}
            normalMap={rearIoPbr.normalMap}
            normalScale={new THREE.Vector2(0.7, 0.7)}
            roughnessMap={rearIoPbr.roughnessMap}
            metalness={0.82}
            roughness={0.4}
            clearcoat={0.18}
          />
        </mesh>
        {/* Dual Gold Wi-Fi 7 SMA Antenna Posts */}
        {[-0.14, -0.21].map((wy, idx) => (
          <mesh key={`wifi-${idx}`} position={[-0.19, wy, 0.055]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.02, 0.02, 0.06, 16]} />
            <meshStandardMaterial color="#e0b548" metalness={0.96} roughness={0.18} />
          </mesh>
        ))}
        {motherboard.hasRgb && (
          <mesh position={[0.04, 0, 0.155]}>
            <boxGeometry args={[0.035, 0.56, 0.014]} />
            <meshStandardMaterial
              ref={rgbMatRef}
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={rgbMode === 'off' ? 0 : 1.7}
              toneMapped={false}
            />
          </mesh>
        )}
      </group>

      {/* === 3. Beveled Machined Aluminum VRM Heatsinks === */}
      <group position={[cpuSocketX, isItx ? h / 2 - 0.16 : cpuSocketY + 0.48, 0.11]}>
        <mesh geometry={vrmTopGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={metalPbr.map}
            normalMap={metalPbr.normalMap}
            normalScale={new THREE.Vector2(0.65, 0.65)}
            roughnessMap={metalPbr.roughnessMap}
            metalness={0.9}
            roughness={0.34}
            clearcoat={0.2}
          />
        </mesh>
        {(isItx ? [-0.24, -0.12, 0, 0.12, 0.24] : [-0.36, -0.24, -0.12, 0, 0.12, 0.24, 0.36]).map(
          (fx, i) => (
            <mesh key={i} position={[fx, 0, (isItx ? 0.082 : 0.102) * vrmScale]}>
              <boxGeometry args={[0.028, (isItx ? 0.12 : 0.17) * vrmScale, 0.024]} />
              <meshStandardMaterial
                color={motherboard.accentColor}
                metalness={0.94}
                roughness={0.2}
              />
            </mesh>
          )
        )}
      </group>

      {/* Ferrite VRM Chokes & Solid Metallic Capacitors (Top + Left L-Shaped Power Phase Array!) */}
      {Array.from({ length: isItx ? 6 : 8 }, (_, i) => (
        <group
          key={`vrm-${i}`}
          position={[
            cpuSocketX - (isItx ? 0.26 : 0.36) + i * 0.104,
            isItx ? cpuSocketY + 0.36 : cpuSocketY + 0.32,
            0.045,
          ]}
        >
          <mesh>
            <boxGeometry args={[0.068, 0.068, 0.056]} />
            <meshStandardMaterial color="#2a2d34" metalness={0.72} roughness={0.36} />
          </mesh>
          <mesh position={[0, -0.068, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.062, 18]} />
            <meshStandardMaterial color="#d8dee8" metalness={0.96} roughness={0.16} />
          </mesh>
        </group>
      ))}
      {Array.from({ length: isItx ? 4 : 6 }, (_, i) => (
        <group
          key={`vrm-l-${i}`}
          position={[
            cpuSocketX - (isItx ? 0.34 : 0.42),
            cpuSocketY - (isItx ? 0.18 : 0.26) + i * 0.104,
            0.045,
          ]}
        >
          <mesh>
            <boxGeometry args={[0.068, 0.068, 0.056]} />
            <meshStandardMaterial color="#2a2d34" metalness={0.72} roughness={0.36} />
          </mesh>
          <mesh position={[-0.068, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.062, 18]} />
            <meshStandardMaterial color="#d8dee8" metalness={0.96} roughness={0.16} />
          </mesh>
        </group>
      ))}

      {/* === 4. CPU Socket Retention Frame & Lever === */}
      <group position={[cpuSocketX, cpuSocketY, 0.032]}>
        <mesh>
          <boxGeometry args={[0.5, 0.54, 0.03]} />
          <meshStandardMaterial color="#21242b" metalness={0.55} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.018]}>
          <boxGeometry args={[0.46, 0.5, 0.012]} />
          <meshStandardMaterial color="#b2b9c4" metalness={0.95} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <boxGeometry args={[0.36, 0.4, 0.014]} />
          <meshStandardMaterial color="#16191f" metalness={0.4} roughness={0.6} />
        </mesh>
        <mesh position={[0.27, 0, 0.025]}>
          <cylinderGeometry args={[0.01, 0.01, 0.46, 12]} />
          <meshStandardMaterial color="#dae0ea" metalness={0.96} roughness={0.16} />
        </mesh>
      </group>

      {/* === 5. DIMM Memory Slots === */}
      <group position={[w * (isItx ? 0.3 : 0.25), isItx ? 0.04 : cpuSocketY, 0.048]}>
        {Array.from({ length: motherboard.memorySlots }, (_, i) => {
          const spacing = 0.088;
          const xPos = (i - (motherboard.memorySlots - 1) / 2) * spacing;
          return (
            <group key={i} position={[xPos, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.042, 1.32, 0.068]} />
                <meshStandardMaterial
                  color={i % 2 === 1 ? '#282c34' : '#14161b'}
                  metalness={0.42}
                  roughness={0.48}
                />
              </mesh>
              <mesh position={[0, 0.67, 0.01]}>
                <boxGeometry args={[0.05, 0.04, 0.08]} />
                <meshStandardMaterial color="#4c5260" metalness={0.48} roughness={0.42} />
              </mesh>
              <mesh position={[0, -0.67, 0.01]}>
                <boxGeometry args={[0.05, 0.04, 0.08]} />
                <meshStandardMaterial color="#4c5260" metalness={0.48} roughness={0.42} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* === 6. Steel-Reinforced PCIe x16 Slot === */}
      <group position={[-0.14, isItx ? -h * 0.36 : -h * 0.11, 0.055]}>
        <mesh>
          <boxGeometry args={[0.96, 0.085, 0.08]} />
          <meshStandardMaterial color="#d2d8e2" metalness={0.96} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[0.9, 0.042, 0.06]} />
          <meshStandardMaterial color="#090a0d" metalness={0.3} roughness={0.7} />
        </mesh>
      </group>

      {!isItx && (
        <group position={[-0.14, -h * 0.28, 0.05]}>
          <mesh>
            <boxGeometry args={[0.94, 0.075, 0.072]} />
            <meshStandardMaterial color="#252931" metalness={0.54} roughness={0.44} />
          </mesh>
          <mesh position={[0, 0, 0.014]}>
            <boxGeometry args={[0.88, 0.036, 0.055]} />
            <meshStandardMaterial color="#090a0d" metalness={0.3} roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* === 7. Beveled Brushed M.2 NVMe Heatsink Armor (exposed bare M.2 slot on entry boards!) === */}
      {!isEntry ? (
        <group position={[0.02, isItx ? -h * 0.2 : -h * 0.02, 0.045]}>
          <mesh geometry={m2HeatsinkGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={metalPbr.map}
              normalMap={metalPbr.normalMap}
              normalScale={new THREE.Vector2(0.6, 0.6)}
              roughnessMap={metalPbr.roughnessMap}
              metalness={0.9}
              roughness={0.34}
              clearcoat={0.2}
            />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[0.78, 0.028, 0.012]} />
            <meshStandardMaterial color={motherboard.accentColor} metalness={0.94} roughness={0.2} />
          </mesh>
          {[-0.38, 0.38].map((sx, idx) => (
            <mesh key={idx} position={[sx, 0, 0.031]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.01, 14]} />
              <meshStandardMaterial color="#d8dee8" metalness={0.96} roughness={0.18} />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh position={[-0.38, isItx ? -h * 0.2 : -h * 0.02, 0.035]}>
          <boxGeometry args={[0.06, 0.22, 0.04]} />
          <meshStandardMaterial color="#121418" metalness={0.3} roughness={0.65} />
        </mesh>
      )}

      {/* === 8. Beveled Machined Chipset Heatsink === */}
      {!isItx && (
        <group position={[w * 0.24, -h * 0.28, 0.07]}>
          <mesh geometry={chipsetGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={metalPbr.map}
              normalMap={metalPbr.normalMap}
              normalScale={new THREE.Vector2(0.65, 0.65)}
              roughnessMap={metalPbr.roughnessMap}
              metalness={0.9}
              roughness={0.32}
              clearcoat={0.25}
            />
          </mesh>
          <mesh position={[0, 0, 0.055]}>
            <boxGeometry args={[0.5, 0.036, 0.014]} />
            <meshStandardMaterial color={motherboard.accentColor} metalness={0.95} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* === 9. Shiny Silver CR2032 CMOS Coin Battery & Gold Audio Caps === */}
      <group position={[-w * 0.24, -h * 0.2, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.105, 0.105, 0.036, 32]} />
          <meshStandardMaterial color="#14161b" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.01, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.032, 36]} />
          <meshStandardMaterial color="#f1f5f9" metalness={0.98} roughness={0.1} />
        </mesh>
      </group>
      {!isItx &&
        [-0.36, -0.3, -0.24, -0.18].map((ay, idx) => (
          <mesh
            key={`aud-${idx}`}
            position={[-w * 0.42, h * ay, 0.044]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.024, 0.024, 0.055, 18]} />
            <meshStandardMaterial color="#dca93d" metalness={0.92} roughness={0.2} />
          </mesh>
        ))}

      {/* === 10. 24-Pin ATX, 8-Pin EPS, USB 3.0, USB-C Type-E, SATA, Pin Headers, POST Debug LED & Screws === */}
      <mesh position={[w / 2 - 0.09, cpuSocketY - 0.14, 0.07]}>
        <boxGeometry args={[0.1, 0.56, 0.11]} />
        <meshStandardMaterial color="#121418" metalness={0.25} roughness={0.65} />
      </mesh>
      <mesh position={[-w * 0.24, h / 2 - 0.08, 0.07]}>
        <boxGeometry args={[0.24, 0.1, 0.11]} />
        <meshStandardMaterial color="#121418" metalness={0.25} roughness={0.65} />
      </mesh>
      {/* Blue-Shrouded 19-Pin USB 3.0 Header + Metallic USB-C Type-E Key-A Socket */}
      <mesh position={[w / 2 - 0.09, -h * 0.14, 0.064]}>
        <boxGeometry args={[0.085, 0.22, 0.095]} />
        <meshStandardMaterial color="#1d4ed8" metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[w / 2 - 0.09, -h * 0.05, 0.058]}>
        <boxGeometry args={[0.065, 0.11, 0.08]} />
        <meshStandardMaterial color="#c4ccd8" metalness={0.94} roughness={0.2} />
      </mesh>
      {!isItx && (
        <mesh position={[w / 2 - 0.09, -h * 0.26, 0.055]}>
          <boxGeometry args={[0.1, 0.36, 0.085]} />
          <meshStandardMaterial color="#14161c" metalness={0.3} roughness={0.6} />
        </mesh>
      )}

      {/* 2-Digit POST Code Debug LED + Onboard START/RESET Buttons on High/Flagship Boards */}
      {(motherboard.vrmTier === 'high' || motherboard.vrmTier === 'flagship') && !isItx && (
        <group position={[w / 2 - 0.22, h / 2 - 0.22, 0.052]}>
          <mesh>
            <boxGeometry args={[0.17, 0.12, 0.055]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.3} roughness={0.5} />
          </mesh>
          {/* Crisp illuminated amber-red "A0" 7-segment POST indicator strips */}
          <mesh position={[-0.036, 0, 0.03]}>
            <boxGeometry args={[0.048, 0.072, 0.005]} />
            <meshStandardMaterial
              color="#ff3b1f"
              emissive="#ff3b1f"
              emissiveIntensity={rgbMode === 'off' ? 0.35 : 1.5}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0.036, 0, 0.03]}>
            <boxGeometry args={[0.048, 0.072, 0.005]} />
            <meshStandardMaterial
              color="#ff3b1f"
              emissive="#ff3b1f"
              emissiveIntensity={rgbMode === 'off' ? 0.35 : 1.5}
              toneMapped={false}
            />
          </mesh>
          {/* Micro metallic START button */}
          <mesh position={[-0.14, 0, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.032, 16]} />
            <meshStandardMaterial color="#cfd5e0" metalness={0.94} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Exposed Gold Pin-Header Banks along Top & Bottom PCB Edges (PWM / ARGB / USB / F_PANEL) */}
      {[
        [0.18, h / 2 - 0.1],
        [0.32, h / 2 - 0.1],
        [w * 0.34, h / 2 - 0.11],
        [-w * 0.4, -h / 2 + 0.06],
        [-w * 0.31, -h / 2 + 0.06],
        [-w * 0.08, -h / 2 + 0.06],
        [w * 0.02, -h / 2 + 0.06],
        [w * 0.3, -h / 2 + 0.06],
      ].map(([hx, hy], idx) => (
        <group key={`hdr-${idx}`} position={[hx, hy, 0.035]}>
          <mesh>
            <boxGeometry args={[0.095, 0.042, 0.036]} />
            <meshStandardMaterial color="#101216" metalness={0.3} roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <boxGeometry args={[0.072, 0.014, 0.026]} />
            <meshStandardMaterial color="#e0b548" metalness={0.96} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {/* Real Metallic Phillips ATX Mounting Screws on Perimeter Standoff Pads */}
      {(isItx
        ? [
            [-w / 2 + 0.1, h / 2 - 0.1],
            [w / 2 - 0.1, h / 2 - 0.1],
            [-w / 2 + 0.1, -h / 2 + 0.1],
            [w / 2 - 0.1, -h / 2 + 0.1],
          ]
        : [
            [-w / 2 + 0.09, h / 2 - 0.09],
            [0, h / 2 - 0.09],
            [w / 2 - 0.09, h / 2 - 0.09],
            [-w / 2 + 0.09, 0],
            [w / 2 - 0.09, 0],
            [-w / 2 + 0.09, -h / 2 + 0.09],
            [0, -h / 2 + 0.09],
            [w / 2 - 0.09, -h / 2 + 0.09],
          ]
      ).map(([sx, sy], idx) => (
        <mesh key={`mbscr-${idx}`} position={[sx, sy, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.028, 0.028, 0.018, 14]} />
          <meshStandardMaterial color="#d2d8e4" metalness={0.96} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
};
