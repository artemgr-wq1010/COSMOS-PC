import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CaseComponent, RgbMode } from '../../types/hardware';
import { TemperatureUnit } from '../../types/settings';
import {
  getHoneycombMeshPBR,
  getHyteTouchScreenTexture,
  getPowderCoatPBR,
  getWoodPBR,
} from '../textures';
import { getRoundedBoxGeometry, getSweptFanBladeGeometry } from './geometryUtils';
import { updateRgbMaterial } from './rgbUtils';

interface CaseModelProps {
  pcCase: CaseComponent;
  sideGlassOpen: boolean;
  fansSpinning: boolean;
  rgbMode: RgbMode;
  cpuShort?: string;
  gpuShort?: string;
  wattage?: number;
  temperatureUnit?: TemperatureUnit;
  inspectMode?: boolean;
}

/** Realistic slotted matte-rubber cable routing grommet on motherboard tray / PSU shroud */
const CableGrommet: React.FC<{
  position: [number, number, number];
  size: [number, number];
  rotation?: [number, number, number];
}> = ({ position, size, rotation = [0, 0, 0] }) => (
  <group position={position} rotation={rotation}>
    {/* Outer molded rubber bezel */}
    <mesh>
      <boxGeometry args={[size[0], size[1], 0.035]} />
      <meshStandardMaterial color="#0b0c0f" metalness={0.08} roughness={0.88} />
    </mesh>
    {/* Deep dark pass-through slit */}
    <mesh position={[0, 0, 0.012]}>
      <boxGeometry args={[size[0] * 0.42, size[1] * 0.72, 0.02]} />
      <meshStandardMaterial color="#020203" metalness={0.0} roughness={1.0} />
    </mesh>
  </group>
);

const CaseFan: React.FC<{
  size?: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  spinning: boolean;
  rgbMode: RgbMode;
  phase?: number;
}> = ({ size = 1.06, position, rotation = [0, 0, 0], spinning, rgbMode, phase = 0 }) => {
  const rotorRef = useRef<THREE.Group>(null);
  const rgbMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const radius = size * 0.44;
  const frameGeo = useMemo(() => getRoundedBoxGeometry(size, size, 0.19, 0.032, 2), [size]);
  const bladeGeo = useMemo(() => getSweptFanBladeGeometry(radius), [radius]);

  useFrame((state, delta) => {
    if (spinning && rotorRef.current) {
      rotorRef.current.rotation.z -= delta * 9.5;
    }
    if (rgbMatRef.current) {
      updateRgbMaterial(rgbMatRef.current, rgbMode, state.clock.elapsedTime, phase, 1.75);
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={frameGeo}>
        <meshStandardMaterial color="#14161a" metalness={0.38} roughness={0.48} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.2, 28]} />
        <meshStandardMaterial color="#07080a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.1]}>
        <torusGeometry args={[radius * 0.94, 0.017, 12, 36]} />
        <meshStandardMaterial
          ref={rgbMatRef}
          color="#ffffff"
          emissive="#ffffff"
          emissiveIntensity={rgbMode === 'off' ? 0 : 1.6}
          toneMapped={false}
        />
      </mesh>
      <group ref={rotorRef}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.25, radius * 0.25, 0.14, 20]} />
          <meshStandardMaterial color="#242832" metalness={0.65} roughness={0.32} />
        </mesh>
        {[0, 1, 2, 3, 4, 5, 6].map((b) => (
          <group key={b} rotation={[0, 0, (b / 7) * Math.PI * 2]}>
            <mesh geometry={bladeGeo} position={[radius * 0.22, 0, 0]}>
              <meshStandardMaterial color="#1c1f26" metalness={0.28} roughness={0.44} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

export const CaseModel: React.FC<CaseModelProps> = ({
  pcCase,
  sideGlassOpen,
  fansSpinning,
  rgbMode,
  cpuShort = 'Ryzen 7 9800X3D',
  gpuShort = 'RTX 5090',
  wattage = 450,
  temperatureUnit = 'C',
  inspectMode = false,
}) => {
  const W = pcCase.dimensionsMm[0] / 100;
  const H = pcCase.dimensionsMm[1] / 100;
  const D = pcCase.dimensionsMm[2] / 100;
  const t = 0.07;

  const isAquarium = pcCase.designStyle === 'aquarium';
  const isHyte = pcCase.designStyle === 'hyte-y70';
  const isWood = pcCase.designStyle === 'wood-north';
  const isDualChamber = isAquarium || isHyte;

  const hyteScreenH = H - 0.36;
  const hyteScreenW = 0.84;

  const meshPbr = useMemo(() => getHoneycombMeshPBR(true), []);
  const woodPbr = useMemo(() => getWoodPBR(), []);
  const chassisPbr = useMemo(
    () => getPowderCoatPBR(pcCase.primaryColor),
    [pcCase.primaryColor]
  );
  const hyteScreenTex = useMemo(
    () =>
      getHyteTouchScreenTexture(
        cpuShort,
        gpuShort,
        wattage,
        temperatureUnit,
        hyteScreenW / hyteScreenH
      ),
    [cpuShort, gpuShort, wattage, temperatureUnit, hyteScreenH]
  );

  const glassGroupRef = useRef<THREE.Group>(null);
  const glassMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  // Dark smoked crystal-clear tempered glass (0.075 opacity -> preserves deep pure blacks!)
  useFrame((_, delta) => {
    const targetZ = sideGlassOpen ? W / 2 + 1.15 : W / 2;
    const targetOpacity = sideGlassOpen ? 0.015 : 0.075;
    if (glassGroupRef.current) {
      glassGroupRef.current.position.z = THREE.MathUtils.lerp(
        glassGroupRef.current.position.z,
        targetZ,
        Math.min(1, delta * 7)
      );
      glassGroupRef.current.visible = glassGroupRef.current.position.z < W / 2 + 1.05;
    }
    if (glassMatRef.current) {
      glassMatRef.current.opacity = THREE.MathUtils.lerp(
        glassMatRef.current.opacity,
        targetOpacity,
        Math.min(1, delta * 7)
      );
    }
  });

  // Dynamically calibrated fan sizes & positions so fans NEVER clip GPU, I/O shroud, or frame on ANY case!
  const frontFanCount = H > 4.2 ? 3 : 2;
  const frontFanSize = Math.min(1.06, (H - 0.88) / frontFanCount - 0.06);
  const frontFanStep = frontFanSize + 0.08;

  const sideFanSize = Math.min(1.04, (H - 0.72) / 3 - 0.05);
  const sideFanStep = sideFanSize + 0.05;
  // Side intake fans sit RECESSED flush inside the rear-chamber partition cutout (zero protrusion into GPU!)
  const sideFanX = D / 2 - 0.72;
  const sideFanZ = -W / 2 + 0.85;

  // Rear exhaust fan dynamically centered between motherboard I/O shroud and side glass
  const rearFanSize = isDualChamber
    ? Math.min(1.04, W - 1.2)
    : Math.min(1.0, W - 0.88);
  const rearFanZ = isDualChamber ? 0.48 : Math.min(W / 2 - 0.62, Math.max(0.24, -W / 2 + 1.14));
  const rearFanY = Math.min(H * 0.17, H / 2 - 0.85);

  const woodSlatCount = 10;
  const slatGeo = useMemo(
    () => getRoundedBoxGeometry(0.11, H - 0.2, (W - 0.48) / woodSlatCount, 0.018, 2),
    [H, W]
  );

  // Tray Z plane (shared reference for grommets)
  const trayZ = -W / 2 + (isDualChamber ? 0.96 : 0.24);
  // Dual-chamber solid tray ends neatly before the recessed side-fan bay cutout
  const dualTrayRightEdge = sideFanX - sideFanSize / 2 - 0.06;
  const dualTrayLeftEdge = -D / 2 + 0.08;
  const dualTrayWidth = Math.max(2.0, dualTrayRightEdge - dualTrayLeftEdge);
  const dualTrayCenterX = (dualTrayLeftEdge + dualTrayRightEdge) / 2;

  return (
    <group scale={inspectMode ? 0.85 : 1.0}>
      {/* === 1. Bottom Chassis Floor & Machined Feet === */}
      <mesh position={[0, -H / 2 + t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[D, t, W]} />
        <meshStandardMaterial
          map={chassisPbr.map}
          normalMap={chassisPbr.normalMap}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          roughnessMap={chassisPbr.roughnessMap}
          metalness={0.6}
          roughness={0.54}
        />
      </mesh>
      {[
        [-D / 2 + 0.4, -H / 2 - 0.1, -W / 2 + 0.3],
        [D / 2 - 0.4, -H / 2 - 0.1, -W / 2 + 0.3],
        [-D / 2 + 0.4, -H / 2 - 0.1, W / 2 - 0.3],
        [D / 2 - 0.4, -H / 2 - 0.1, W / 2 - 0.3],
      ].map((pos, i) => (
        <group key={i} position={pos as [number, number, number]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.18, 0.16, 0.2, 24]} />
            <meshStandardMaterial color="#0d0e11" metalness={0.42} roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.184, 0.184, 0.03, 24]} />
            <meshStandardMaterial color="#6e7582" metalness={0.9} roughness={0.24} />
          </mesh>
        </group>
      ))}

      {/* === 2. Top Panel Frame with Magnetic Mesh Filter === */}
      <group position={[0, H / 2 - t / 2, 0]}>
        <mesh position={[0, 0, -W / 2 + 0.14]} castShadow>
          <boxGeometry args={[D, t, 0.28]} />
          <meshStandardMaterial color={pcCase.primaryColor} metalness={0.62} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, W / 2 - 0.14]} castShadow>
          <boxGeometry args={[D, t, 0.28]} />
          <meshStandardMaterial color={pcCase.primaryColor} metalness={0.62} roughness={0.4} />
        </mesh>
        <mesh position={[-D / 2 + 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, W]} />
          <meshStandardMaterial color={pcCase.primaryColor} metalness={0.62} roughness={0.4} />
        </mesh>
        <mesh position={[D / 2 - 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, W]} />
          <meshStandardMaterial color={pcCase.primaryColor} metalness={0.62} roughness={0.4} />
        </mesh>
        <mesh position={[0, t * 0.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[D - 0.54, W - 0.54]} />
          <meshStandardMaterial
            map={meshPbr.map}
            normalMap={meshPbr.normalMap}
            normalScale={new THREE.Vector2(0.95, 0.95)}
            roughnessMap={meshPbr.roughnessMap}
            metalness={0.68}
            roughness={0.52}
          />
        </mesh>
        <mesh position={[D / 2 - 0.22, t * 0.55, W * 0.22]}>
          <cylinderGeometry args={[0.055, 0.055, 0.02, 20]} />
          <meshStandardMaterial color="#dce1ea" metalness={0.94} roughness={0.18} />
        </mesh>
      </group>

      {/* === 3. Back Cable-Management Wall, Motherboard Tray & Rubber Grommets === */}
      <mesh position={[0, 0, -W / 2 + t / 2]} castShadow receiveShadow>
        <boxGeometry args={[D, H, t]} />
        <meshStandardMaterial
          map={chassisPbr.map}
          normalMap={chassisPbr.normalMap}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          roughnessMap={chassisPbr.roughnessMap}
          metalness={0.6}
          roughness={0.54}
        />
      </mesh>
      {/* Internal Motherboard Tray (stops cleanly before recessed side-fan bay in dual-chamber cases) */}
      <mesh
        position={[isDualChamber ? dualTrayCenterX : -0.25, isDualChamber ? 0 : 0.15, trayZ]}
        receiveShadow
      >
        <boxGeometry
          args={[isDualChamber ? dualTrayWidth : D * 0.72, isDualChamber ? H - 0.14 : H - 0.3, 0.04]}
        />
        <meshStandardMaterial color="#14161a" metalness={0.52} roughness={0.5} />
      </mesh>

      {/* Rubber Cable-Routing Grommets mounted flush on the motherboard tray */}
      <CableGrommet position={[dualTrayRightEdge - 0.22, H * 0.16, trayZ + 0.015]} size={[0.2, 0.56]} />
      <CableGrommet position={[dualTrayRightEdge - 0.22, -H * 0.18, trayZ + 0.015]} size={[0.2, 0.52]} />
      <CableGrommet position={[-D / 2 + 0.72, H / 2 - 0.42, trayZ + 0.015]} size={[0.38, 0.14]} />
      <CableGrommet position={[-D / 2 + 1.05, -H / 2 + (isDualChamber ? 0.38 : 1.08), trayZ + 0.015]} size={[0.42, 0.14]} />
      <CableGrommet position={[-D / 2 + 1.85, -H / 2 + (isDualChamber ? 0.38 : 1.08), trayZ + 0.015]} size={[0.42, 0.14]} />

      {/* === 4. Rear Panel with Properly Aligned Exhaust Fan === */}
      <group position={[-D / 2 + t / 2, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[t, H, W]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.6}
            roughness={0.54}
          />
        </mesh>
        <CaseFan
          size={rearFanSize}
          position={[0.14, rearFanY, rearFanZ]}
          rotation={[0, Math.PI / 2, 0]}
          spinning={fansSpinning}
          rgbMode={rgbMode}
          phase={0.1}
        />
      </group>

      {/* === 5. PSU Shroud with Rubber GPU Cable Pass-Through Grommet (Classic / Wood / Mini) === */}
      {!isDualChamber && (
        <group position={[-0.24, -H / 2 + (H < 4.0 ? 0.45 : 0.52), 0]}>
          <mesh position={[0, 0.44, 0]} receiveShadow>
            <boxGeometry args={[D - 0.62, 0.04, W - 0.14]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.58}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[D * 0.16, 0, W / 2 - 0.1]}>
            <boxGeometry args={[D * 0.52, H < 4.0 ? 0.8 : 0.88, 0.04]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.58}
              roughness={0.5}
            />
          </mesh>
          {/* Rubber cable pass-through grommet on top of PSU shroud for GPU power cable */}
          <CableGrommet
            position={[0.28, 0.465, 0.34]}
            size={[0.36, 0.18]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </group>
      )}

      {/* === 6. Front Panel Design Variants === */}
      {isWood && (
        <group position={[D / 2 - 0.04, 0, 0]}>
          <mesh position={[-0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[W - 0.16, H - 0.22]} />
            <meshStandardMaterial
              map={meshPbr.map}
              normalMap={meshPbr.normalMap}
              normalScale={new THREE.Vector2(0.9, 0.9)}
              roughnessMap={meshPbr.roughnessMap}
              metalness={0.58}
              roughness={0.56}
            />
          </mesh>
          {Array.from({ length: woodSlatCount }, (_, i) => {
            const zPos = -W / 2 + 0.16 + (i / (woodSlatCount - 1)) * (W - 0.32);
            return (
              <mesh
                key={i}
                geometry={slatGeo}
                position={[0.04, 0, zPos]}
                castShadow
                receiveShadow
              >
                <meshPhysicalMaterial
                  map={woodPbr.map}
                  normalMap={woodPbr.normalMap}
                  normalScale={new THREE.Vector2(0.85, 0.85)}
                  roughnessMap={woodPbr.roughnessMap}
                  metalness={0.04}
                  roughness={0.72}
                  clearcoat={0.22}
                  clearcoatRoughness={0.42}
                />
              </mesh>
            );
          })}
          <mesh position={[0.04, H / 2 - 0.1, 0]}>
            <boxGeometry args={[0.12, 0.035, W - 0.14]} />
            <meshStandardMaterial color="#c49c5e" metalness={0.92} roughness={0.22} />
          </mesh>
          {Array.from({ length: frontFanCount }, (_, i) => {
            const fy = (i - (frontFanCount - 1) / 2) * frontFanStep + 0.1;
            return (
              <CaseFan
                key={i}
                size={frontFanSize}
                position={[-0.28, fy, 0.06]}
                rotation={[0, -Math.PI / 2, 0]}
                spinning={fansSpinning}
                rgbMode={rgbMode}
                phase={0.3 + i * 0.18}
              />
            );
          })}
        </group>
      )}

      {(pcCase.designStyle === 'mesh-classic' || pcCase.designStyle === 'mini-mesh') && (
        <group position={[D / 2 - 0.04, 0, 0]}>
          <mesh position={[0, 0, -W / 2 + 0.08]}>
            <boxGeometry args={[0.14, H, 0.16]} />
            <meshStandardMaterial color={pcCase.primaryColor} metalness={0.58} roughness={0.44} />
          </mesh>
          <mesh position={[0, 0, W / 2 - 0.08]}>
            <boxGeometry args={[0.14, H, 0.16]} />
            <meshStandardMaterial color={pcCase.primaryColor} metalness={0.58} roughness={0.44} />
          </mesh>
          <mesh position={[0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[W - 0.26, H - 0.24]} />
            <meshStandardMaterial
              map={meshPbr.map}
              normalMap={meshPbr.normalMap}
              normalScale={new THREE.Vector2(1.0, 1.0)}
              roughnessMap={meshPbr.roughnessMap}
              metalness={0.7}
              roughness={0.5}
            />
          </mesh>
          {Array.from({ length: frontFanCount }, (_, i) => {
            const fy = (i - (frontFanCount - 1) / 2) * frontFanStep + 0.1;
            return (
              <CaseFan
                key={i}
                size={frontFanSize}
                position={[-0.24, fy, 0.06]}
                rotation={[0, -Math.PI / 2, 0]}
                spinning={fansSpinning}
                rgbMode={rgbMode}
                phase={0.25 + i * 0.16}
              />
            );
          })}
        </group>
      )}

      {isAquarium && (
        <group>
          <mesh position={[D / 2 - 0.035, 0, -W / 2 + 0.48]} castShadow>
            <boxGeometry args={[0.07, H, 0.96]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.6}
              roughness={0.52}
            />
          </mesh>
          {/* Dark crystal-clear smoked front glass (zero milky haze!) */}
          <mesh position={[D / 2 - 0.02, 0, 0.48]}>
            <boxGeometry args={[0.03, H - 0.16, W - 0.98]} />
            <meshPhysicalMaterial
              color="#07080b"
              transparent
              opacity={0.075}
              roughness={0.03}
              metalness={0.0}
              ior={1.52}
              reflectivity={0.9}
              envMapIntensity={0.45}
              clearcoat={1}
              clearcoatRoughness={0.02}
              depthWrite={false}
            />
          </mesh>
          {/* 3x Side Intake Fans recessed cleanly inside the partition bay (zero GPU collision!) */}
          {[-sideFanStep, 0, sideFanStep].map((fy, i) => (
            <CaseFan
              key={i}
              size={sideFanSize}
              position={[sideFanX, fy, sideFanZ]}
              rotation={[0, 0, 0]}
              spinning={fansSpinning}
              rgbMode={rgbMode}
              phase={0.3 + i * 0.15}
            />
          ))}
        </group>
      )}

      {isHyte && (
        <group>
          <mesh position={[D / 2 - 0.035, 0, -W / 2 + 0.48]} castShadow>
            <boxGeometry args={[0.07, H, 0.96]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.6}
              roughness={0.52}
            />
          </mesh>
          {/* Dark smoked front glass pane */}
          <mesh position={[D / 2 - 0.02, 0, 0.12]}>
            <boxGeometry args={[0.03, H - 0.16, W - 1.66]} />
            <meshPhysicalMaterial
              color="#07080b"
              transparent
              opacity={0.075}
              roughness={0.03}
              metalness={0.0}
              ior={1.52}
              reflectivity={0.9}
              envMapIntensity={0.45}
              clearcoat={1}
              clearcoatRoughness={0.02}
              depthWrite={false}
            />
          </mesh>
          {/* Chamfered 45° Corner 4K Telemetry Display (aspect-locked 1:1 -> zero text stretching!) */}
          <group position={[D / 2 - 0.36, 0, W / 2 - 0.36]} rotation={[0, Math.PI / 4, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.96, H - 0.16, 0.08]} />
              <meshStandardMaterial color="#111317" metalness={0.68} roughness={0.32} />
            </mesh>
            <mesh position={[0, 0, 0.046]}>
              <planeGeometry args={[hyteScreenW, hyteScreenH]} />
              <meshPhysicalMaterial
                map={hyteScreenTex}
                emissiveMap={hyteScreenTex}
                emissive="#ffffff"
                emissiveIntensity={0.78}
                roughness={0.08}
                metalness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.04}
              />
            </mesh>
          </group>
          {/* 3x Side Intake Fans recessed cleanly inside the partition bay (zero GPU collision!) */}
          {[-sideFanStep, 0, sideFanStep].map((fy, i) => (
            <CaseFan
              key={i}
              size={sideFanSize}
              position={[sideFanX, fy, sideFanZ]}
              rotation={[0, 0, 0]}
              spinning={fansSpinning}
              rgbMode={rgbMode}
              phase={0.25 + i * 0.15}
            />
          ))}
        </group>
      )}

      {/* === 7. Removable Dark Smoked Tempered Glass Side Panel (Zero Gray Haze!) === */}
      <group ref={glassGroupRef} position={[0, 0, W / 2]}>
        <mesh position={[isHyte ? -0.34 : 0, 0, 0]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, H - 0.14, 0.032]} />
          <meshPhysicalMaterial
            ref={glassMatRef}
            color="#07080b"
            transparent
            opacity={0.075}
            roughness={0.03}
            metalness={0.0}
            ior={1.52}
            reflectivity={0.92}
            envMapIntensity={0.45}
            clearcoat={1}
            clearcoatRoughness={0.02}
            depthWrite={false}
          />
        </mesh>
        {/* Crisp black ceramic perimeter silkscreen edges */}
        <mesh position={[isHyte ? -0.34 : 0, H / 2 - 0.12, 0.02]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, 0.1, 0.01]} />
          <meshStandardMaterial color="#07080a" roughness={0.25} />
        </mesh>
        <mesh position={[isHyte ? -0.34 : 0, -H / 2 + 0.12, 0.02]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, 0.1, 0.01]} />
          <meshStandardMaterial color="#07080a" roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};
