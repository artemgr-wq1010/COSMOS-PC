import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GpuComponent, RgbMode } from '../../types/hardware';
import { GraphicsQuality } from '../../types/settings';
import {
  getGpuBackplatePBR,
  getGpuSideLabelTexture,
  getPowderCoatPBR,
} from '../textures';
import {
  getGpuShroudCutoutGeometry,
  getRoundedBoxGeometry,
  getSweptFanBladeGeometry,
} from './geometryUtils';
import { updateRgbMaterial } from './rgbUtils';

interface GpuModelProps {
  gpu: GpuComponent;
  fansSpinning: boolean;
  rgbMode: RgbMode;
  quality?: GraphicsQuality;
  inspectMode?: boolean;
}

/** High-detail axial GPU fan rotor with 11 sculpted swept sickle blades & outer barrier ring */
const AxialFan: React.FC<{
  radius: number;
  position: [number, number, number];
  spinning: boolean;
  accentColor: string;
  speed?: number;
}> = ({ radius, position, spinning, accentColor, speed = 11 }) => {
  const rotorRef = useRef<THREE.Group>(null);
  const bladeCount = 11;
  const bladeGeo = useMemo(() => getSweptFanBladeGeometry(radius), [radius]);

  useFrame((_, delta) => {
    if (spinning && rotorRef.current) {
      rotorRef.current.rotation.y -= delta * speed;
    }
  });

  const blades = useMemo(
    () => Array.from({ length: bladeCount }, (_, i) => (i / bladeCount) * Math.PI * 2),
    []
  );

  return (
    <group position={position}>
      {/* Beveled circular shroud aperture ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, radius * 0.068, 16, 44]} />
        <meshPhysicalMaterial
          color="#101216"
          metalness={0.62}
          roughness={0.34}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
        />
      </mesh>
      {/* Chamfered metallic inner trim ring */}
      <mesh position={[0, -0.016, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.96, radius * 0.016, 12, 40]} />
        <meshStandardMaterial color={accentColor} metalness={0.92} roughness={0.2} />
      </mesh>
      {/* Spinning rotor */}
      <group ref={rotorRef}>
        {/* Outer axial-tech linking ring */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.89, radius * 0.022, 12, 40]} />
          <meshStandardMaterial color="#1a1d24" metalness={0.42} roughness={0.38} />
        </mesh>
        {/* Center motor hub */}
        <mesh>
          <cylinderGeometry args={[radius * 0.28, radius * 0.29, 0.052, 32]} />
          <meshStandardMaterial color="#1d2027" metalness={0.8} roughness={0.24} />
        </mesh>
        {/* Concentric brushed aluminum center cap */}
        <mesh position={[0, -0.028, 0]}>
          <cylinderGeometry args={[radius * 0.18, radius * 0.18, 0.01, 28]} />
          <meshStandardMaterial color={accentColor} metalness={0.95} roughness={0.16} />
        </mesh>
        {/* 11 sculpted curved sickle blades */}
        {blades.map((angle, idx) => (
          <group key={idx} rotation={[0, angle, 0]}>
            <mesh
              geometry={bladeGeo}
              position={[radius * 0.23, 0, 0]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <meshPhysicalMaterial
                color="#262b34"
                metalness={0.42}
                roughness={0.34}
                clearcoat={0.28}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export const GpuModel: React.FC<GpuModelProps> = ({
  gpu,
  fansSpinning,
  rgbMode,
  quality = 'ultra',
  inspectMode = false,
}) => {
  const length = gpu.lengthMm / 100;
  const thickness = Math.max(0.36, gpu.slots * 0.19);
  const depth = Math.min(1.42, Math.max(1.06, 1.0 + (gpu.slots - 2.0) * 0.24));

  const shroudPbr = useMemo(() => getPowderCoatPBR(gpu.shroudColor), [gpu.shroudColor]);
  const backplatePbr = useMemo(
    () =>
      getGpuBackplatePBR(
        gpu.brand,
        gpu.series,
        gpu.designStyle === 'partner-silver',
        (length - 0.04) / (depth * 0.96)
      ),
    [gpu.brand, gpu.series, gpu.designStyle, length, depth]
  );
  const labelTex = useMemo(
    () => getGpuSideLabelTexture(gpu.name, gpu.brand, gpu.accentColor),
    [gpu.name, gpu.brand, gpu.accentColor]
  );

  const fanLayout = useMemo(() => {
    const usableLen = length - 0.24;
    const maxRadius = Math.min(depth * 0.4, (usableLen / gpu.fans) * 0.44);
    const centers: number[] = [];
    for (let i = 0; i < gpu.fans; i++) {
      centers.push(0.14 + ((i + 0.5) / gpu.fans) * usableLen);
    }
    return { radius: maxRadius, centers };
  }, [length, depth, gpu.fans]);

  // Sculpted chamfered geometries (Bottom shroud has TRUE circular fan cutouts!)
  const shroudBottomGeo = useMemo(
    () =>
      getGpuShroudCutoutGeometry(
        length - 0.02,
        depth,
        fanLayout.centers,
        fanLayout.radius,
        0.072
      ),
    [length, depth, fanLayout.centers, fanLayout.radius]
  );
  const shroudFrontGeo = useMemo(
    () => getRoundedBoxGeometry(length - 0.02, thickness * 0.74, 0.052, 0.016, 3),
    [length, thickness]
  );
  const backplateGeo = useMemo(
    () => getRoundedBoxGeometry(length - 0.04, 0.036, depth * 0.96, 0.01, 2),
    [length, depth]
  );
  const endCapGeo = useMemo(
    () => getRoundedBoxGeometry(0.048, thickness * 0.9, depth * 0.98, 0.015, 2),
    [thickness, depth]
  );

  const rgbMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const finInstRef = useRef<THREE.InstancedMesh>(null);

  useFrame((state) => {
    if (gpu.hasRgb && rgbMatRef.current) {
      updateRgbMaterial(rgbMatRef.current, rgbMode, state.clock.elapsedTime, 0.15, 2.2);
    }
  });

  // Single-draw-call dense instanced aluminum heatsink fin stack
  const finCount =
    quality === 'ultra'
      ? Math.min(68, Math.max(28, Math.round(length * 20)))
      : quality === 'high'
        ? Math.min(48, Math.max(22, Math.round(length * 14)))
        : Math.min(30, Math.max(16, Math.round(length * 9)));

  useEffect(() => {
    const inst = finInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const usable = length - 0.18;
    for (let i = 0; i < finCount; i++) {
      const fx = 0.12 + (i / (finCount - 1)) * usable;
      dummy.position.set(fx, -thickness * 0.02, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [finCount, length, thickness]);

  const pinBlocks = useMemo(() => {
    switch (gpu.powerConnector) {
      case 'none':
        return [];
      case '6-pin':
        return [{ w: 0.12 }];
      case '8-pin':
        return [{ w: 0.15 }];
      case '2x8-pin':
        return [{ w: 0.15 }, { w: 0.15 }];
      case '3x8-pin':
        return [{ w: 0.15 }, { w: 0.15 }, { w: 0.15 }];
      case '12VHPWR':
        return [{ w: 0.19 }];
    }
  }, [gpu.powerConnector]);

  const offsetX = inspectMode ? -length / 2 : 0;

  return (
    <group position={[offsetX, 0, 0]}>
      {/* === 1. Rear Brushed Stainless Steel I/O Bracket with HDMI/DP Ports === */}
      <group position={[0.015, 0, 0]}>
        <mesh castShadow receiveShadow position={[0, -thickness * 0.05, 0]}>
          <boxGeometry args={[0.025, thickness + 0.16, depth + 0.04]} />
          <meshStandardMaterial color="#bfc5cf" metalness={0.94} roughness={0.22} />
        </mesh>
        <mesh position={[0.02, thickness * 0.5 + 0.08, -depth * 0.35]}>
          <boxGeometry args={[0.08, 0.02, 0.24]} />
          <meshStandardMaterial color="#b6bcc6" metalness={0.94} roughness={0.22} />
        </mesh>
        {[-0.36, -0.14, 0.08, 0.3].map((pz, i) => (
          <group key={i} position={[-0.014, thickness * 0.22, pz]}>
            <mesh>
              <boxGeometry args={[0.022, 0.055, 0.14]} />
              <meshStandardMaterial color="#090a0d" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[0.004, 0, 0]}>
              <boxGeometry args={[0.01, 0.04, 0.12]} />
              <meshStandardMaterial color="#ddb84f" metalness={0.94} roughness={0.2} />
            </mesh>
          </group>
        ))}
        {[-0.32, -0.1, 0.12, 0.34].map((vz, i) => (
          <mesh key={`v-${i}`} position={[-0.014, -thickness * 0.18, vz]}>
            <boxGeometry args={[0.026, thickness * 0.32, 0.13]} />
            <meshStandardMaterial color="#050608" metalness={0.3} roughness={0.8} />
          </mesh>
        ))}
      </group>

      {/* === 2. Internal Matte Black PCB + Gold PCIe x16 Edge Fingers === */}
      <mesh position={[length * 0.44, thickness * 0.36, 0]} castShadow>
        <boxGeometry args={[length * 0.86, 0.026, depth * 0.92]} />
        <meshStandardMaterial color="#0f1217" metalness={0.24} roughness={0.58} />
      </mesh>
      <group position={[0.62, thickness * 0.36, -depth * 0.51]}>
        <mesh>
          <boxGeometry args={[0.92, 0.024, 0.11]} />
          <meshStandardMaterial color="#102118" metalness={0.25} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, -0.042]}>
          <boxGeometry args={[0.88, 0.028, 0.032]} />
          <meshStandardMaterial color="#e2b84c" metalness={0.96} roughness={0.18} />
        </mesh>
      </group>

      {/* === 3. Beveled Machined Aluminum Backplate (1K Sobel NormalMap + Clearcoat) === */}
      <group position={[length / 2, thickness * 0.46, 0]}>
        <mesh geometry={backplateGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={backplatePbr.map}
            normalMap={backplatePbr.normalMap}
            normalScale={new THREE.Vector2(0.75, 0.75)}
            roughnessMap={backplatePbr.roughnessMap}
            metalness={0.86}
            roughness={0.5}
            clearcoat={0.25}
            clearcoatRoughness={0.32}
          />
        </mesh>
        {/* GPU Die X-Bracket & Exposed MLCC Capacitor Array */}
        <group position={[-length * 0.14, 0.022, 0]}>
          <mesh>
            <boxGeometry args={[0.35, 0.016, 0.35]} />
            <meshStandardMaterial color="#adb4bf" metalness={0.95} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.005, 0]}>
            <boxGeometry args={[0.25, 0.018, 0.25]} />
            <meshStandardMaterial color="#10141a" metalness={0.35} roughness={0.52} />
          </mesh>
          {[-0.06, 0, 0.06].map((cx, i) =>
            [-0.06, 0, 0.06].map((cz, j) => (
              <mesh key={`${i}-${j}`} position={[cx, 0.016, cz]}>
                <boxGeometry args={[0.024, 0.012, 0.016]} />
                <meshStandardMaterial color="#c49a47" metalness={0.86} roughness={0.26} />
              </mesh>
            ))
          )}
        </group>
        {/* 6 Machined Backplate Perimeter Fastener Screws */}
        {[
          [-length * 0.42, -depth * 0.4],
          [-length * 0.42, depth * 0.4],
          [0, -depth * 0.41],
          [0, depth * 0.41],
          [length * 0.42, -depth * 0.4],
          [length * 0.42, depth * 0.4],
        ].map(([sx, sz], i) => (
          <mesh key={`bps-${i}`} position={[sx, 0.022, sz]}>
            <cylinderGeometry args={[0.018, 0.018, 0.01, 12]} />
            <meshStandardMaterial color="#cfd5e0" metalness={0.95} roughness={0.18} />
          </mesh>
        ))}
        {/* Physical Dual-BIOS Micro Toggle Switch (OC / SILENT) on front top edge */}
        <group position={[length * 0.14, 0.01, depth * 0.46]}>
          <mesh>
            <boxGeometry args={[0.09, 0.024, 0.036]} />
            <meshStandardMaterial color="#181b22" metalness={0.5} roughness={0.45} />
          </mesh>
          <mesh position={[-0.018, 0.016, 0]}>
            <boxGeometry args={[0.024, 0.02, 0.022]} />
            <meshStandardMaterial color="#d8dee8" metalness={0.94} roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* === 4. Dense Instanced Brushed Aluminum Heatsink Fin Stack === */}
      <instancedMesh
        ref={finInstRef}
        args={[undefined, undefined, finCount]}
        key={finCount}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.01, thickness * 0.68, depth * 0.88]} />
        <meshStandardMaterial color="#b2b9c4" metalness={0.92} roughness={0.24} />
      </instancedMesh>

      {/* === 5. Sintered Copper Heatpipes + Protruding End Caps === */}
      {[-0.29, -0.1, 0.1, 0.29].map((hz, i) => (
        <group key={`hp-${i}`}>
          <mesh
            position={[length * 0.5, 0.02, hz * depth * 0.85]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.024, 0.024, length - 0.16, 18]} />
            <meshStandardMaterial color="#d47a49" metalness={0.96} roughness={0.18} />
          </mesh>
          {/* Machined sintered heatpipe tip peeking cleanly at the +X radiator end */}
          <mesh
            position={[length + 0.014, 0.02, hz * depth * 0.72]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.024, 0.024, 0.034, 14]} />
            <meshStandardMaterial color="#c87243" metalness={0.96} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {/* === 6. Sculpted Chamfered Powder-Coated Shroud (NormalMap + Clearcoat Trim) === */}
      <mesh
        geometry={shroudBottomGeo}
        position={[length / 2, -thickness * 0.42, 0]}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={shroudPbr.map}
          normalMap={shroudPbr.normalMap}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughnessMap={shroudPbr.roughnessMap}
          metalness={0.22}
          roughness={0.46}
          clearcoat={0.1}
          clearcoatRoughness={0.38}
        />
      </mesh>

      <mesh
        geometry={shroudFrontGeo}
        position={[length / 2, 0.02, depth * 0.49]}
        castShadow
      >
        <meshPhysicalMaterial
          map={shroudPbr.map}
          normalMap={shroudPbr.normalMap}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughnessMap={shroudPbr.roughnessMap}
          metalness={0.24}
          roughness={0.44}
          clearcoat={0.12}
          clearcoatRoughness={0.35}
        />
      </mesh>

      {/* Upper & lower CNC chamfered brand-distinctive accent bars & Founders Edition X-frame */}
      {gpu.designStyle === 'founders' ? (
        <>
          {/* Iconic NVIDIA Founders Edition Titanium Infinity Hourglass Frame */}
          <mesh position={[length / 2, thickness * 0.36, depth * 0.518]}>
            <boxGeometry args={[length - 0.04, 0.052, 0.032]} />
            <meshStandardMaterial color="#8f97a3" metalness={0.95} roughness={0.22} />
          </mesh>
          <mesh position={[length / 2, -thickness * 0.36, depth * 0.518]}>
            <boxGeometry args={[length - 0.04, 0.052, 0.032]} />
            <meshStandardMaterial color="#8f97a3" metalness={0.95} roughness={0.22} />
          </mesh>
          {/* Diagonal hourglass ribs cleanly framing the centered GEFORCE RTX nameplate (zero overlap!) */}
          <mesh position={[length * 0.13, 0, depth * 0.522]} rotation={[0, 0, 0.42]}>
            <boxGeometry args={[0.042, thickness * 0.84, 0.026]} />
            <meshStandardMaterial color="#969eab" metalness={0.94} roughness={0.22} />
          </mesh>
          <mesh position={[length * 0.87, 0, depth * 0.522]} rotation={[0, 0, -0.42]}>
            <boxGeometry args={[0.042, thickness * 0.84, 0.026]} />
            <meshStandardMaterial color="#969eab" metalness={0.94} roughness={0.22} />
          </mesh>
        </>
      ) : gpu.designStyle === 'amd-ref' ? (
        <>
          {/* Iconic AMD Radeon Reference Crimson-Red Anodized Accent Bar + Machined Silver Spine */}
          <mesh position={[length / 2, thickness * 0.35, depth * 0.52]} rotation={[0.2, 0, 0]}>
            <boxGeometry args={[length - 0.05, 0.046, 0.028]} />
            <meshStandardMaterial color="#dc2626" metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh position={[length / 2, -thickness * 0.35, depth * 0.518]} rotation={[-0.2, 0, 0]}>
            <boxGeometry args={[length - 0.06, 0.034, 0.024]} />
            <meshStandardMaterial color="#aeb6c4" metalness={0.92} roughness={0.22} />
          </mesh>
        </>
      ) : gpu.designStyle === 'intel-arc' ? (
        <>
          {/* Sleek Intel Arc Limited Edition Matte Unibody + Brushed Silver Perimeter Trim */}
          <mesh position={[length / 2, thickness * 0.35, depth * 0.518]}>
            <boxGeometry args={[length - 0.04, 0.032, 0.024]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[length / 2, -thickness * 0.35, depth * 0.518]}>
            <boxGeometry args={[length - 0.04, 0.032, 0.024]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.94} roughness={0.18} />
          </mesh>
        </>
      ) : (
        <>
          <mesh position={[length / 2, thickness * 0.34, depth * 0.518]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[length - 0.06, 0.036, 0.024]} />
            <meshStandardMaterial color={gpu.accentColor} metalness={0.94} roughness={0.18} />
          </mesh>
          <mesh position={[length / 2, -thickness * 0.35, depth * 0.518]} rotation={[-0.25, 0, 0]}>
            <boxGeometry args={[length - 0.06, 0.03, 0.024]} />
            <meshStandardMaterial color={gpu.accentColor} metalness={0.92} roughness={0.2} />
          </mesh>
        </>
      )}

      {/* Beveled end cap (+X) */}
      <mesh geometry={endCapGeo} position={[length - 0.015, 0, 0]}>
        <meshStandardMaterial
          map={shroudPbr.map}
          normalMap={shroudPbr.normalMap}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughnessMap={shroudPbr.roughnessMap}
          metalness={0.24}
          roughness={0.46}
        />
      </mesh>

      {/* Ultra-Crisp 1.5K Brand & Model Side Nameplate (locked to exact 1536/288 = 5.333 aspect ratio) */}
      {(() => {
        const labelAspect = 1536 / 288;
        const maxH = Math.min(0.24, thickness * 0.44);
        const maxW = Math.min(1.56, length * 0.56);
        const plateW = Math.min(maxW, maxH * labelAspect);
        const plateH = plateW / labelAspect;
        return (
          <mesh position={[length * 0.42, 0.03, depth * 0.522]}>
            <planeGeometry args={[plateW, plateH]} />
            <meshPhysicalMaterial
              map={labelTex}
              metalness={0.35}
              roughness={0.3}
              clearcoat={0.4}
              clearcoatRoughness={0.2}
            />
          </mesh>
        );
      })()}

      {/* Frosted Acrylic RGB Diffuser Lightbar */}
      {gpu.hasRgb && (
        <mesh position={[length * 0.42, thickness * 0.21, depth * 0.526]}>
          <boxGeometry args={[length * 0.65, 0.022, 0.016]} />
          <meshStandardMaterial
            ref={rgbMatRef}
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={rgbMode === 'off' ? 0 : 1.8}
            roughness={0.22}
            toneMapped={false}
          />
        </mesh>
      )}

      {/* === 7. Power Connectors === */}
      {pinBlocks.length > 0 && (
        <group position={[length * 0.78, thickness * 0.14, depth * 0.49]}>
          {pinBlocks.map((b, idx) => (
            <group key={idx} position={[(idx - (pinBlocks.length - 1) / 2) * 0.18, 0, 0]}>
              <mesh>
                <boxGeometry args={[b.w, 0.11, 0.094]} />
                <meshStandardMaterial color="#0b0c0f" metalness={0.28} roughness={0.62} />
              </mesh>
              <mesh position={[0, 0, 0.048]}>
                <boxGeometry args={[b.w * 0.78, 0.068, 0.01]} />
                <meshStandardMaterial color="#ddb248" metalness={0.94} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* === 8. Sculpted 11-Blade Axial Fans === */}
      {fanLayout.centers.map((cx, idx) => (
        <AxialFan
          key={idx}
          radius={fanLayout.radius}
          position={[cx, -thickness * 0.46, 0]}
          spinning={fansSpinning}
          accentColor={gpu.accentColor}
          speed={idx % 2 === 0 ? 11.5 : -11.5}
        />
      ))}
    </group>
  );
};
