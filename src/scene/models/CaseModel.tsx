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
import { getCaseLayoutMetrics } from './caseLayout';
import { getRoundedBoxGeometry } from './geometryUtils';
import { RealisticFan } from './RealisticFan';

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
    {/* Outer molded rubber bezel with recessed center flaps */}
    <mesh>
      <boxGeometry args={[size[0], size[1], 0.036]} />
      <meshStandardMaterial color="#0b0c0f" metalness={0.08} roughness={0.88} />
    </mesh>
    {/* Deep dark pass-through slit */}
    <mesh position={[0, 0, 0.014]}>
      <boxGeometry args={[size[0] * 0.44, size[1] * 0.74, 0.018]} />
      <meshStandardMaterial color="#020203" metalness={0.0} roughness={1.0} />
    </mesh>
    {/* Center rubber split membrane seam */}
    <mesh position={[0, 0, 0.02]}>
      <boxGeometry args={[size[0] * 0.06, size[1] * 0.72, 0.008]} />
      <meshStandardMaterial color="#16181e" metalness={0.1} roughness={0.9} />
    </mesh>
  </group>
);

/** Machined knurled thumbscrew for side panels & rear brackets */
const Thumbscrew: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
}> = ({ position, rotation = [0, 0, Math.PI / 2] }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <cylinderGeometry args={[0.042, 0.042, 0.052, 16]} />
      <meshStandardMaterial color="#2a2f3a" metalness={0.86} roughness={0.32} />
    </mesh>
    <mesh position={[0, 0.028, 0]}>
      <cylinderGeometry args={[0.036, 0.036, 0.01, 16]} />
      <meshStandardMaterial color="#b9c1ce" metalness={0.94} roughness={0.22} />
    </mesh>
  </group>
);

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
  const m = getCaseLayoutMetrics(pcCase);
  const {
    W,
    H,
    D,
    t,
    isAquarium,
    isHyte,
    isWood,
    isDualChamber,
    isCompactCase,
    trayZ,
    trayCenterX,
    trayWidth,
    grommetRightX,
    grommetTopX,
    grommetTopY,
    grommetBotY,
    sideFanSize,
    sideFanStep,
    sideFanX,
    sideFanZ,
    frontFanCount,
    frontFanSize,
    frontFanStep,
    rearFanSize,
    rearFanZ,
    rearFanY,
  } = m;

  // Strictly disjoint inner vertical span between Bottom Floor and Top Frame (ZERO Z-fighting!)
  const innerH = H - 2 * t - 0.006;

  const hyteScreenH = innerH - 0.22;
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

  const woodSlatCount = 10;
  const slatGeo = useMemo(
    () => getRoundedBoxGeometry(0.11, innerH - 0.06, (W - 0.48) / woodSlatCount, 0.018, 2),
    [innerH, W]
  );

  // Rear panel strict non-overlapping Z bounds (starts strictly in front of Back Cover -W/2 + t)
  const rearWallWidthZ = W - t - 0.008;
  const rearWallCenterZ = t / 2 + 0.002;

  // Dual-chamber front-right pillar non-overlapping Z bounds
  const dcPillarWidthZ = 0.96 - t - 0.006;
  const dcPillarCenterZ = -W / 2 + t + 0.004 + dcPillarWidthZ / 2;

  // Classic mesh front back-edge pillar non-overlapping Z bounds
  const meshBackPillarW = Math.max(0.06, 0.16 - t - 0.006);
  const meshBackPillarZ = -W / 2 + t + 0.004 + meshBackPillarW / 2;

  // Rear panel hardware coordinates (in rear panel local Y/Z space)
  const rearIoY = H / 2 - (isCompactCase ? 1.25 : 1.48);
  const rearIoZ = isDualChamber ? -W / 2 + 1.22 : -W / 2 + 0.5;
  const rearPsuY = isDualChamber ? -H / 2 + 0.98 : -H / 2 + (isCompactCase ? 0.47 : 0.51);
  const rearPsuZ = isDualChamber ? -W / 2 + 0.51 : 0.02;

  return (
    <group scale={inspectMode ? 0.85 : 1.0}>
      {/* === 1. Bottom Chassis Floor, Machined Feet & Bottom PSU Dust Filter === */}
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
      {/* Internal bottom magnetic dust filter rail */}
      <mesh position={[0.15, -H / 2 + t + 0.004, isDualChamber ? 0.45 : 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[D * 0.62, isDualChamber ? W * 0.5 : W * 0.62]} />
        <meshStandardMaterial
          map={meshPbr.map}
          normalMap={meshPbr.normalMap}
          normalScale={new THREE.Vector2(0.75, 0.75)}
          roughnessMap={meshPbr.roughnessMap}
          metalness={0.65}
          roughness={0.58}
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
            <meshStandardMaterial color="#7b8391" metalness={0.92} roughness={0.22} />
          </mesh>
        </group>
      ))}

      {/* === 2. Top Panel Frame (Disjoint Non-Overlapping Rails!) + Magnetic Mesh + Front I/O Cluster === */}
      <group position={[0, H / 2 - t / 2, 0]}>
        {/* Full-length back & front longitudinal top rails */}
        <mesh position={[0, 0, -W / 2 + 0.14]} castShadow receiveShadow>
          <boxGeometry args={[D, t, 0.28]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
        <mesh position={[0, 0, W / 2 - 0.14]} castShadow receiveShadow>
          <boxGeometry args={[D, t, 0.28]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
        {/* Strictly shortened rear & front cross-rails between the two longitudinal rails (zero overlap!) */}
        <mesh position={[-D / 2 + 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, Math.max(0.2, W - 0.568)]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
        <mesh position={[D / 2 - 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, Math.max(0.2, W - 0.568)]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.62}
            roughness={0.48}
          />
        </mesh>
        {/* Recessed top magnetic mesh filter */}
        <mesh position={[0, t * 0.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[D - 0.57, W - 0.57]} />
          <meshStandardMaterial
            map={meshPbr.map}
            normalMap={meshPbr.normalMap}
            normalScale={new THREE.Vector2(0.95, 0.95)}
            roughnessMap={meshPbr.roughnessMap}
            metalness={0.68}
            roughness={0.52}
          />
        </mesh>

        {/* Detailed Top Front-Panel I/O Cluster: Power LED Button, Reset, 2x USB 3.0, USB-C, 3.5mm Jack */}
        <group position={[D / 2 - 0.14, t * 0.5 + 0.005, W * 0.06]}>
          {/* Illuminated Power button */}
          <mesh position={[0, 0.008, 0.34]}>
            <cylinderGeometry args={[0.056, 0.056, 0.018, 22]} />
            <meshStandardMaterial color="#cfd5e0" metalness={0.94} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.018, 0.34]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.032, 0.044, 22]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          {/* Small Reset tactile button */}
          <mesh position={[0, 0.006, 0.21]}>
            <cylinderGeometry args={[0.022, 0.022, 0.014, 16]} />
            <meshStandardMaterial color="#767e8c" metalness={0.88} roughness={0.28} />
          </mesh>
          {/* 2x USB 3.0 Type-A ports with blue interior tongues */}
          {[0.08, -0.06].map((uz, idx) => (
            <group key={idx} position={[0, 0.005, uz]}>
              <mesh>
                <boxGeometry args={[0.055, 0.012, 0.095]} />
                <meshStandardMaterial color="#0b0c0f" metalness={0.5} roughness={0.45} />
              </mesh>
              <mesh position={[0.008, 0.004, 0]}>
                <boxGeometry args={[0.02, 0.008, 0.075]} />
                <meshStandardMaterial color="#2563eb" metalness={0.4} roughness={0.45} />
              </mesh>
            </group>
          ))}
          {/* USB-C 3.2 Gen2 port */}
          <mesh position={[0, 0.005, -0.19]}>
            <boxGeometry args={[0.032, 0.012, 0.072]} />
            <meshStandardMaterial color="#adb4c2" metalness={0.92} roughness={0.24} />
          </mesh>
          {/* 3.5mm Audio Combo Jack */}
          <mesh position={[0, 0.006, -0.3]}>
            <cylinderGeometry args={[0.026, 0.026, 0.014, 16]} />
            <meshStandardMaterial color="#090a0d" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      </group>

      {/* === 3. Back Steel Side Cover (-Z, ZERO Z-Fighting! + Stamped Vents & Thumbscrews) === */}
      <group position={[0, 0, -W / 2 + t / 2]}>
        {/* Strictly inset between top & bottom frames -> ZERO coplanar corner glitching! */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[D - 0.006, innerH, t]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.48, 0.48)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.6}
            roughness={0.54}
          />
        </mesh>

        {/* Crisp outer stamped steel trim frame lines on back cover exterior (-Z face) */}
        <mesh position={[0, innerH / 2 - 0.06, -t / 2 - 0.003]}>
          <boxGeometry args={[D - 0.18, 0.025, 0.006]} />
          <meshStandardMaterial color="#1f232c" metalness={0.7} roughness={0.38} />
        </mesh>
        <mesh position={[0, -innerH / 2 + 0.06, -t / 2 - 0.003]}>
          <boxGeometry args={[D - 0.18, 0.025, 0.006]} />
          <meshStandardMaterial color="#1f232c" metalness={0.7} roughness={0.38} />
        </mesh>

        {/* Perforated Back-Cover Ventilation Grilles (Dual-Chamber side-fan + PSU vents, or Classic airflow vent) */}
        {isDualChamber ? (
          <>
            {/* Tall vertical intake mesh vent behind the 3 side intake fans */}
            <group position={[sideFanX, 0, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[sideFanSize + 0.14, sideFanStep * 3 + 0.16, 0.008]} />
                <meshStandardMaterial color="#101216" metalness={0.58} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <planeGeometry args={[sideFanSize + 0.02, sideFanStep * 3 + 0.02]} />
                <meshStandardMaterial
                  map={meshPbr.map}
                  normalMap={meshPbr.normalMap}
                  normalScale={new THREE.Vector2(0.95, 0.95)}
                  roughnessMap={meshPbr.roughnessMap}
                  metalness={0.72}
                  roughness={0.48}
                />
              </mesh>
            </group>
            {/* Lower rear-chamber PSU side intake mesh vent */}
            <group position={[-D / 2 + 0.95, -H / 2 + 1.05, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[1.38, 1.32, 0.008]} />
                <meshStandardMaterial color="#101216" metalness={0.58} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <planeGeometry args={[1.26, 1.2]} />
                <meshStandardMaterial
                  map={meshPbr.map}
                  normalMap={meshPbr.normalMap}
                  normalScale={new THREE.Vector2(0.95, 0.95)}
                  roughnessMap={meshPbr.roughnessMap}
                  metalness={0.72}
                  roughness={0.48}
                />
              </mesh>
            </group>
          </>
        ) : (
          /* Classic case stamped airflow exhaust strip along front vertical edge of back cover */
          <group position={[D / 2 - 0.42, 0, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
            <mesh>
              <boxGeometry args={[0.38, innerH - 0.56, 0.008]} />
              <meshStandardMaterial color="#101216" metalness={0.58} roughness={0.48} />
            </mesh>
            <mesh position={[0, 0, 0.006]}>
              <planeGeometry args={[0.3, innerH - 0.66]} />
              <meshStandardMaterial
                map={meshPbr.map}
                normalMap={meshPbr.normalMap}
                normalScale={new THREE.Vector2(0.9, 0.9)}
                roughnessMap={meshPbr.roughnessMap}
                metalness={0.72}
                roughness={0.5}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* === 4. Internal Motherboard Tray, Rubber Grommets, Cable Straps & Rear PWM/ARGB Hub === */}
      <mesh
        position={[trayCenterX, isDualChamber ? 0 : 0.14, trayZ]}
        receiveShadow
      >
        <boxGeometry
          args={[trayWidth, isDualChamber ? innerH - 0.04 : innerH - 0.24, 0.042]}
        />
        <meshStandardMaterial color="#14161b" metalness={0.52} roughness={0.5} />
      </mesh>

      {/* Motherboard Tray Stamped CPU Backplate Maintenance Cutout Frame */}
      <mesh position={[-D / 2 + 1.25, H * 0.16, trayZ - 0.025]}>
        <boxGeometry args={[0.92, 0.92, 0.012]} />
        <meshStandardMaterial color="#090a0d" metalness={0.4} roughness={0.75} />
      </mesh>

      {/* Rear-Chamber PWM / 5V ARGB Fan Hub Controller PCB (visible behind tray in dual-chamber & exploded view) */}
      <group position={[trayCenterX + 0.25, H * 0.08, trayZ - 0.042]}>
        <mesh>
          <boxGeometry args={[0.58, 0.36, 0.036]} />
          <meshStandardMaterial color="#0f1218" metalness={0.38} roughness={0.55} />
        </mesh>
        {[-0.2, -0.1, 0, 0.1, 0.2].map((px, i) => (
          <mesh key={i} position={[px, 0.12, -0.02]}>
            <boxGeometry args={[0.055, 0.04, 0.024]} />
            <meshStandardMaterial color="#1c202a" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
        {[-0.2, -0.1, 0, 0.1, 0.2].map((px, i) => (
          <mesh key={`b-${i}`} position={[px, -0.12, -0.02]}>
            <boxGeometry args={[0.055, 0.04, 0.024]} />
            <meshStandardMaterial color="#c8cdd8" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Velcro Cable-Management Straps along routing edge of motherboard tray */}
      {[H * 0.24, 0.0, -H * 0.22].map((vy, idx) => (
        <mesh key={`velcro-${idx}`} position={[grommetRightX + 0.15, vy, trayZ + 0.024]}>
          <boxGeometry args={[0.075, 0.14, 0.018]} />
          <meshStandardMaterial color="#181a20" metalness={0.12} roughness={0.92} />
        </mesh>
      ))}

      {/* Precision-Aligned Rubber Cable-Routing Grommets (synchronized 1:1 with PCAssembly.tsx!) */}
      <CableGrommet position={[grommetRightX, H * 0.16, trayZ + 0.016]} size={[0.2, 0.56]} />
      <CableGrommet position={[grommetRightX, -H * 0.18, trayZ + 0.016]} size={[0.2, 0.52]} />
      <CableGrommet position={[grommetTopX, grommetTopY, trayZ + 0.016]} size={[0.42, 0.14]} />
      <CableGrommet position={[-D / 2 + 1.05, grommetBotY, trayZ + 0.016]} size={[0.44, 0.14]} />
      <CableGrommet position={[-D / 2 + 1.85, grommetBotY, trayZ + 0.016]} size={[0.44, 0.14]} />

      {/* === 5. Rear I/O Panel (-X, Disjoint Geometry -> ZERO Z-Fighting! + Full Real PC Rear Details) === */}
      <group position={[-D / 2 + t / 2, 0, 0]}>
        {/* Main Rear Steel Wall strictly inset inside Top, Bottom, and Back Side Cover */}
        <mesh position={[0, 0, rearWallCenterZ]} castShadow receiveShadow>
          <boxGeometry args={[t, innerH, rearWallWidthZ]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.6}
            roughness={0.54}
          />
        </mesh>

        {/* Rear Panel Exterior Details (-X outward face at x = -t/2 - 0.005) */}
        <group position={[-t / 2 - 0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          {/* 5a. Rear Exhaust Fan Honeycomb Vent Grille + Bezel + 4 Screws (aligned with real spinning fan!) */}
          <group position={[rearFanZ, rearFanY, 0]}>
            <mesh position={[0, 0, -0.001]}>
              <boxGeometry args={[rearFanSize * 0.94, rearFanSize * 0.94, 0.004]} />
              <meshStandardMaterial color="#1d212a" metalness={0.72} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.002]}>
              <planeGeometry args={[rearFanSize * 0.88, rearFanSize * 0.88]} />
              <meshStandardMaterial
                color="#464d5c"
                map={meshPbr.map}
                normalMap={meshPbr.normalMap}
                normalScale={new THREE.Vector2(0.95, 0.95)}
                roughnessMap={meshPbr.roughnessMap}
                metalness={0.78}
                roughness={0.42}
              />
            </mesh>
            {[
              [-rearFanSize * 0.42, -rearFanSize * 0.42],
              [rearFanSize * 0.42, -rearFanSize * 0.42],
              [-rearFanSize * 0.42, rearFanSize * 0.42],
              [rearFanSize * 0.42, rearFanSize * 0.42],
            ].map(([sx, sy], i) => (
              <mesh key={i} position={[sx, sy, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.022, 0.022, 0.012, 12]} />
                <meshStandardMaterial color="#b4bcc8" metalness={0.94} roughness={0.22} />
              </mesh>
            ))}
          </group>

          {/* 5b. Motherboard Rear I/O Shield Cutout with Detailed Ports (USB, Ethernet, Audio, Gold SMA) */}
          <group position={[rearIoZ, rearIoY, 0.003]}>
            <mesh>
              <boxGeometry args={[0.42, 1.32, 0.014]} />
              <meshStandardMaterial color="#181b22" metalness={0.75} roughness={0.34} />
            </mesh>
            {/* Beveled silver I/O perimeter rim */}
            <mesh position={[0, 0, -0.002]}>
              <boxGeometry args={[0.46, 1.36, 0.008]} />
              <meshStandardMaterial color="#8f97a6" metalness={0.92} roughness={0.24} />
            </mesh>
            {/* USB-A Stacks (Blue / Red / Teal), RJ45 Ethernet, Audio Jacks */}
            {[
              { y: 0.46, c: '#2563eb', w: 0.14, h: 0.11 },
              { y: 0.28, c: '#dc2626', w: 0.14, h: 0.11 },
              { y: 0.1, c: '#1d4ed8', w: 0.14, h: 0.11 },
              { y: -0.08, c: '#0ea5e9', w: 0.14, h: 0.11 },
              { y: -0.26, c: '#d4af37', w: 0.16, h: 0.14 },
            ].map((p, idx) => (
              <group key={idx} position={[0, p.y, 0.01]}>
                <mesh>
                  <boxGeometry args={[p.w + 0.04, p.h + 0.03, 0.014]} />
                  <meshStandardMaterial color="#c4cad4" metalness={0.95} roughness={0.2} />
                </mesh>
                <mesh position={[0, 0, 0.006]}>
                  <boxGeometry args={[p.w, p.h * 0.62, 0.008]} />
                  <meshStandardMaterial color={p.c} metalness={0.45} roughness={0.42} />
                </mesh>
              </group>
            ))}
            {/* Dual Gold Wi-Fi SMA Antenna Posts */}
            {[-0.08, 0.08].map((wx, idx) => (
              <mesh key={`sma-${idx}`} position={[wx, -0.46, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.025, 0.025, 0.048, 16]} />
                <meshStandardMaterial color="#e0b548" metalness={0.96} roughness={0.18} />
              </mesh>
            ))}
          </group>

          {/* 5c. 7 Horizontal Ventilated PCIe Expansion Slot Brackets */}
          <group position={[isDualChamber ? 0.44 : 0.18, isDualChamber ? -0.48 : -0.22, 0.003]}>
            <mesh>
              <boxGeometry args={[1.08, 1.24, 0.012]} />
              <meshStandardMaterial color="#0b0c0f" metalness={0.45} roughness={0.62} />
            </mesh>
            {Array.from({ length: 7 }, (_, i) => {
              const sy = 0.48 - i * 0.16;
              return (
                <group key={i} position={[0, sy, 0.008]}>
                  <mesh>
                    <boxGeometry args={[0.98, 0.11, 0.01]} />
                    <meshStandardMaterial
                      color={i === 1 || i === 2 ? '#b8c0cc' : '#262a33'}
                      metalness={0.85}
                      roughness={0.28}
                    />
                  </mesh>
                  {/* Vented slot cutouts or HDMI/DP ports on active GPU slots */}
                  {i === 1 || i === 2 ? (
                    [-0.3, -0.1, 0.1, 0.3].map((px, pi) => (
                      <mesh key={pi} position={[px, 0, 0.007]}>
                        <boxGeometry args={[0.12, 0.048, 0.008]} />
                        <meshStandardMaterial color="#07080a" metalness={0.5} roughness={0.5} />
                      </mesh>
                    ))
                  ) : (
                    [-0.24, 0.0, 0.24].map((vx, vi) => (
                      <mesh key={vi} position={[vx, 0, 0.007]}>
                        <boxGeometry args={[0.18, 0.042, 0.008]} />
                        <meshStandardMaterial color="#050608" roughness={0.9} />
                      </mesh>
                    ))
                  )}
                </group>
              );
            })}
          </group>

          {/* 5d. Rear PSU Cutout Plate (Honeycomb Exhaust + C14 AC Inlet + Red/Black Rocker Switch) */}
          <group
            position={[rearPsuZ, rearPsuY, 0.004]}
            rotation={[0, 0, isDualChamber ? Math.PI / 2 : 0]}
          >
            <mesh>
              <boxGeometry args={[1.42, 0.8, 0.012]} />
              <meshStandardMaterial color="#121419" metalness={0.62} roughness={0.44} />
            </mesh>
            <mesh position={[0, 0, 0.008]}>
              <planeGeometry args={[1.3, 0.68]} />
              <meshStandardMaterial
                map={meshPbr.map}
                normalMap={meshPbr.normalMap}
                normalScale={new THREE.Vector2(0.95, 0.95)}
                roughnessMap={meshPbr.roughnessMap}
                metalness={0.72}
                roughness={0.48}
              />
            </mesh>
            {/* C14 3-Prong AC Power Socket */}
            <group position={[-0.38, -0.06, 0.016]}>
              <mesh>
                <boxGeometry args={[0.26, 0.2, 0.022]} />
                <meshStandardMaterial color="#090a0d" roughness={0.72} />
              </mesh>
              {[-0.06, 0.06].map((px, i) => (
                <mesh key={i} position={[px, -0.03, 0.012]}>
                  <boxGeometry args={[0.022, 0.045, 0.014]} />
                  <meshStandardMaterial color="#d4dae4" metalness={0.95} roughness={0.18} />
                </mesh>
              ))}
              <mesh position={[0, 0.035, 0.012]}>
                <boxGeometry args={[0.022, 0.045, 0.014]} />
                <meshStandardMaterial color="#d4dae4" metalness={0.95} roughness={0.18} />
              </mesh>
            </group>
            {/* Tactile I/O Power Rocker Switch */}
            <mesh position={[-0.08, -0.06, 0.018]}>
              <boxGeometry args={[0.13, 0.18, 0.028]} />
              <meshStandardMaterial color="#1e222a" roughness={0.48} />
            </mesh>
            <mesh position={[-0.08, -0.02, 0.034]}>
              <boxGeometry args={[0.06, 0.014, 0.004]} />
              <meshStandardMaterial color="#e5e7eb" roughness={0.4} />
            </mesh>
          </group>

          {/* 5e. 4 Rear Knurled Thumbscrews securing both side panels */}
          <Thumbscrew position={[-W / 2 + 0.06, innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[-W / 2 + 0.06, -innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[W / 2 - 0.06, innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[W / 2 - 0.06, -innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
        </group>

        {/* Real Hollow Spinning Rear Exhaust Fan mounted cleanly inside rear wall */}
        <RealisticFan
          size={rearFanSize}
          depth={0.2}
          position={[0.145, rearFanY, rearFanZ]}
          rotation={[0, Math.PI / 2, 0]}
          spinning={fansSpinning}
          rgbMode={rgbMode}
          phase={0.1}
        />
      </group>

      {/* === 6. PSU Shroud with Rubber GPU Cable Pass-Through Grommet (Classic / Wood / Mini) === */}
      {!isDualChamber && (
        <group position={[-0.24, -H / 2 + (isCompactCase ? 0.45 : 0.52), 0]}>
          <mesh position={[0, 0.44, 0]} receiveShadow>
            <boxGeometry args={[D - 0.62, 0.04, W - 0.16]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.45, 0.45)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.58}
              roughness={0.5}
            />
          </mesh>
          {/* Perforated ventilation slots across PSU shroud top */}
          <mesh position={[-0.38, 0.464, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.2, W * 0.52]} />
            <meshStandardMaterial
              map={meshPbr.map}
              normalMap={meshPbr.normalMap}
              normalScale={new THREE.Vector2(0.75, 0.75)}
              roughnessMap={meshPbr.roughnessMap}
              metalness={0.68}
              roughness={0.52}
            />
          </mesh>
          <mesh position={[D * 0.16, 0, W / 2 - 0.1]}>
            <boxGeometry args={[D * 0.52, isCompactCase ? 0.8 : 0.88, 0.04]} />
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

      {/* === 7. Front Panel Design Variants (Disjoint Non-Overlapping Pillars + Real Spinning Fans!) === */}
      {isWood && (
        <group position={[D / 2 - 0.04, 0, 0]}>
          <mesh position={[-0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[W - 0.22, innerH - 0.08]} />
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
          <mesh position={[0.04, H / 2 - t - 0.03, 0]}>
            <boxGeometry args={[0.12, 0.035, W - 0.16]} />
            <meshStandardMaterial color="#c49c5e" metalness={0.92} roughness={0.22} />
          </mesh>
          {Array.from({ length: frontFanCount }, (_, i) => {
            const fy = (i - (frontFanCount - 1) / 2) * frontFanStep + 0.1;
            return (
              <RealisticFan
                key={i}
                size={frontFanSize}
                depth={0.2}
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
          {/* Strictly disjoint vertical front-frame pillars (never coplanar with Top, Bottom, or Back Cover!) */}
          <mesh position={[0, 0, meshBackPillarZ]}>
            <boxGeometry args={[0.13, innerH, meshBackPillarW]} />
            <meshStandardMaterial color={pcCase.primaryColor} metalness={0.58} roughness={0.44} />
          </mesh>
          <mesh position={[0, 0, W / 2 - 0.08]}>
            <boxGeometry args={[0.13, innerH, 0.15]} />
            <meshStandardMaterial color={pcCase.primaryColor} metalness={0.58} roughness={0.44} />
          </mesh>
          <mesh position={[0.04, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[W - 0.28, innerH - 0.08]} />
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
              <RealisticFan
                key={i}
                size={frontFanSize}
                depth={0.2}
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
          {/* Strictly disjoint front-right column (zero overlap with Top, Bottom, or Back Cover!) */}
          <mesh position={[D / 2 - 0.035, 0, dcPillarCenterZ]} castShadow receiveShadow>
            <boxGeometry args={[0.068, innerH, dcPillarWidthZ]} />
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
            <boxGeometry args={[0.03, innerH - 0.02, W - 0.98]} />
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
          {/* 3x Real Hollow Spinning Side Intake Fans recessed cleanly inside partition bay */}
          {[-sideFanStep, 0, sideFanStep].map((fy, i) => (
            <RealisticFan
              key={i}
              size={sideFanSize}
              depth={0.2}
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
          {/* Strictly disjoint front-right column (zero overlap with Top, Bottom, or Back Cover!) */}
          <mesh position={[D / 2 - 0.035, 0, dcPillarCenterZ]} castShadow receiveShadow>
            <boxGeometry args={[0.068, innerH, dcPillarWidthZ]} />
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
            <boxGeometry args={[0.03, innerH - 0.02, W - 1.66]} />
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
              <boxGeometry args={[0.96, innerH - 0.02, 0.08]} />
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
          {/* 3x Real Hollow Spinning Side Intake Fans recessed cleanly inside partition bay */}
          {[-sideFanStep, 0, sideFanStep].map((fy, i) => (
            <RealisticFan
              key={i}
              size={sideFanSize}
              depth={0.2}
              position={[sideFanX, fy, sideFanZ]}
              rotation={[0, 0, 0]}
              spinning={fansSpinning}
              rgbMode={rgbMode}
              phase={0.25 + i * 0.15}
            />
          ))}
        </group>
      )}

      {/* === 8. Removable Dark Smoked Tempered Glass Side Panel (Zero Gray Haze!) === */}
      <group ref={glassGroupRef} position={[0, 0, W / 2]}>
        <mesh position={[isHyte ? -0.34 : 0, 0, 0]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, innerH - 0.02, 0.032]} />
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
        <mesh position={[isHyte ? -0.34 : 0, innerH / 2 - 0.06, 0.02]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, 0.09, 0.01]} />
          <meshStandardMaterial color="#07080a" roughness={0.25} />
        </mesh>
        <mesh position={[isHyte ? -0.34 : 0, -innerH / 2 + 0.06, 0.02]}>
          <boxGeometry args={[isHyte ? D - 0.78 : D - 0.12, 0.09, 0.01]} />
          <meshStandardMaterial color="#07080a" roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};
