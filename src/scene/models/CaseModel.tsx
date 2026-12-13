import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CaseComponent, RgbMode } from '../../types/hardware';
import { TemperatureUnit } from '../../types/settings';
import {
  getHoneycombMeshPBR,
  getHyteTouchScreenTexture,
  getPowderCoatPBR,
  getRearFanGrilleAlphaTexture,
  getRearIoShieldPBR,
  getRearPcieBayPBR,
  getRearPsuPlatePBR,
  getWoodPBR,
} from '../textures';
import { getCaseLayoutMetrics } from './caseLayout';
import { getRearWallWithFanCutoutGeometry, getRoundedBoxGeometry } from './geometryUtils';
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
    rearIoZ,
    rearIoY,
    rearIoW,
    rearIoH,
    rearPcieZ,
    rearPcieY,
    rearPcieW,
    rearPcieH,
    rearPsuZ,
    rearPsuY,
  } = m;

  // Strictly disjoint inner vertical span between Bottom Floor and Top Frame (ZERO Z-fighting!)
  const innerH = H - 2 * t - 0.006;

  // Detect Snow White / Chalk White cases so interior tray & fans match the white finish!
  const isLightCase = useMemo(() => {
    const hex = pcCase.primaryColor.replace('#', '');
    const r = parseInt(hex.slice(0, 2), 16) || 0;
    const g = parseInt(hex.slice(2, 4), 16) || 0;
    const b = parseInt(hex.slice(4, 6), 16) || 0;
    return (r + g + b) / 3 > 155;
  }, [pcCase.primaryColor]);
  const trayColor = isLightCase ? '#d6dce6' : '#14161b';
  const fanFrameColor = isLightCase ? '#d8dde6' : '#15181e';
  const fanBladeColor = isLightCase ? '#c3cad6' : '#282d37';

  const hyteScreenH = innerH - 0.22;
  const hyteScreenW = 0.84;

  const meshPbr = useMemo(() => getHoneycombMeshPBR(true), []);
  const woodPbr = useMemo(() => getWoodPBR(), []);
  const chassisPbr = useMemo(
    () => getPowderCoatPBR(pcCase.primaryColor),
    [pcCase.primaryColor]
  );
  const rearIoPbr = useMemo(() => getRearIoShieldPBR(), []);
  const rearFanGrilleAlpha = useMemo(() => getRearFanGrilleAlphaTexture(), []);
  const rearPciePbr = useMemo(() => getRearPcieBayPBR(), []);
  const rearPsuPbr = useMemo(() => getRearPsuPlatePBR(), []);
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

  // Rear panel strict non-overlapping Z bounds (flush against Back Cover interior face -> zero light leak, zero Z-fighting!)
  const rearWallWidthZ = W - t - 0.002;
  const rearWallCenterZ = t / 2;

  // True extruded Rear Steel Wall with REAL circular fan cutout punched straight through X!
  const rearWallCutoutGeo = useMemo(
    () =>
      getRearWallWithFanCutoutGeometry(
        rearWallWidthZ,
        innerH,
        t,
        rearFanZ - rearWallCenterZ,
        rearFanY,
        rearFanSize * 0.435
      ),
    [rearWallWidthZ, innerH, t, rearFanZ, rearWallCenterZ, rearFanY, rearFanSize]
  );

  // Dual-chamber front-right pillar non-overlapping Z bounds
  const dcPillarWidthZ = 0.96 - t - 0.006;
  const dcPillarCenterZ = -W / 2 + t + 0.004 + dcPillarWidthZ / 2;

  // Classic mesh front back-edge pillar non-overlapping Z bounds
  const meshBackPillarW = Math.max(0.06, 0.16 - t - 0.006);
  const meshBackPillarZ = -W / 2 + t + 0.004 + meshBackPillarW / 2;

  return (
    <group scale={inspectMode ? 0.85 : 1.0}>
      {/* === 1. Bottom Chassis Floor, Machined Feet & Bottom PSU Dust Filter === */}
      <mesh position={[0, -H / 2 + t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[D, t, W]} />
        <meshStandardMaterial
          map={chassisPbr.map}
          normalMap={chassisPbr.normalMap}
          normalScale={new THREE.Vector2(0.18, 0.18)}
          roughnessMap={chassisPbr.roughnessMap}
          metalness={0.2}
          roughness={0.48}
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
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.46}
          />
        </mesh>
        <mesh position={[0, 0, W / 2 - 0.14]} castShadow receiveShadow>
          <boxGeometry args={[D, t, 0.28]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.46}
          />
        </mesh>
        {/* Strictly shortened rear & front cross-rails between the two longitudinal rails (zero overlap!) */}
        <mesh position={[-D / 2 + 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, Math.max(0.2, W - 0.568)]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.46}
          />
        </mesh>
        <mesh position={[D / 2 - 0.14, 0, 0]}>
          <boxGeometry args={[0.28, t, Math.max(0.2, W - 0.568)]} />
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.46}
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
            normalScale={new THREE.Vector2(0.18, 0.18)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.48}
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

        {/* Perforated Back-Cover Ventilation Grilles (High-contrast gunmetal hex mesh catching studio light!) */}
        {isDualChamber ? (
          <>
            {/* Tall vertical intake mesh vent behind the 3 side intake fans */}
            <group position={[sideFanX, 0, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[sideFanSize + 0.16, sideFanStep * 3 + 0.18, 0.01]} />
                <meshStandardMaterial color="#232833" metalness={0.74} roughness={0.38} />
              </mesh>
              <mesh position={[0, 0, 0.007]}>
                <planeGeometry args={[sideFanSize + 0.04, sideFanStep * 3 + 0.04]} />
                <meshStandardMaterial
                  color="#4c5566"
                  map={meshPbr.map}
                  normalMap={meshPbr.normalMap}
                  normalScale={new THREE.Vector2(1.0, 1.0)}
                  roughnessMap={meshPbr.roughnessMap}
                  metalness={0.78}
                  roughness={0.42}
                />
              </mesh>
            </group>
            {/* Lower rear-chamber PSU side intake mesh vent */}
            <group position={[-D / 2 + 0.95, -H / 2 + 1.05, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
              <mesh>
                <boxGeometry args={[1.4, 1.34, 0.01]} />
                <meshStandardMaterial color="#232833" metalness={0.74} roughness={0.38} />
              </mesh>
              <mesh position={[0, 0, 0.007]}>
                <planeGeometry args={[1.28, 1.22]} />
                <meshStandardMaterial
                  color="#4c5566"
                  map={meshPbr.map}
                  normalMap={meshPbr.normalMap}
                  normalScale={new THREE.Vector2(1.0, 1.0)}
                  roughnessMap={meshPbr.roughnessMap}
                  metalness={0.78}
                  roughness={0.42}
                />
              </mesh>
            </group>
          </>
        ) : (
          /* Classic case stamped airflow exhaust strip along front vertical edge of back cover */
          <group position={[D / 2 - 0.42, 0, -t / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
            <mesh>
              <boxGeometry args={[0.4, innerH - 0.56, 0.01]} />
              <meshStandardMaterial color="#232833" metalness={0.74} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.007]}>
              <planeGeometry args={[0.31, innerH - 0.66]} />
              <meshStandardMaterial
                color="#4c5566"
                map={meshPbr.map}
                normalMap={meshPbr.normalMap}
                normalScale={new THREE.Vector2(1.0, 1.0)}
                roughnessMap={meshPbr.roughnessMap}
                metalness={0.78}
                roughness={0.42}
              />
            </mesh>
          </group>
        )}
        {/* Machined Rear Finger-Pull Handle Notch on Back Steel Side Cover */}
        <mesh position={[-D / 2 + 0.14, 0, -t / 2 - 0.012]}>
          <boxGeometry args={[0.09, 0.48, 0.02]} />
          <meshStandardMaterial color="#2a303c" metalness={0.82} roughness={0.32} />
        </mesh>
      </group>

      {/* === 4. Internal Motherboard Tray, Rubber Grommets, Cable Straps & Rear PWM/ARGB Hub === */}
      <mesh
        position={[trayCenterX, isDualChamber ? 0 : 0.14, trayZ]}
        receiveShadow
      >
        <boxGeometry
          args={[trayWidth, isDualChamber ? innerH - 0.04 : innerH - 0.24, 0.042]}
        />
        <meshStandardMaterial color={trayColor} metalness={isLightCase ? 0.28 : 0.52} roughness={0.48} />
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

      {/* === 5. Photorealistic Rear I/O Panel (-X, True Fan Cutout + 2K PBR I/O, PCIe & PSU, ZERO Overlap!) === */}
      <group position={[-D / 2 + t / 2, 0, 0]}>
        {/* Main Rear Steel Wall extruded with TRUE open circular fan aperture! */}
        <mesh
          geometry={rearWallCutoutGeo}
          position={[0, 0, rearWallCenterZ]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            map={chassisPbr.map}
            normalMap={chassisPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={chassisPbr.roughnessMap}
            metalness={0.2}
            roughness={0.48}
          />
        </mesh>

        {/* Rear Panel Exterior Hardware Architecture (-X outward face at x = -t/2 - 0.005) */}
        <group position={[-t / 2 - 0.005, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          {/* 5a. True See-Through Stamped Hexagonal Rear Exhaust Fan Grille (shows spinning blades behind!) */}
          <group position={[rearFanZ, rearFanY, 0.002]}>
            <mesh>
              <planeGeometry args={[rearFanSize * 0.96, rearFanSize * 0.96]} />
              <meshStandardMaterial
                map={rearFanGrilleAlpha}
                alphaTest={0.45}
                side={THREE.DoubleSide}
                metalness={0.78}
                roughness={0.36}
              />
            </mesh>
            {/* 4 Metallic Fan Mounting Screws seated inside corner oval tracks */}
            {[
              [-rearFanSize * 0.39, -rearFanSize * 0.39],
              [rearFanSize * 0.39, -rearFanSize * 0.39],
              [-rearFanSize * 0.39, rearFanSize * 0.39],
              [rearFanSize * 0.39, rearFanSize * 0.39],
            ].map(([sx, sy], i) => (
              <mesh key={i} position={[sx, sy, 0.01]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.024, 0.024, 0.016, 14]} />
                <meshStandardMaterial color="#cfd5e0" metalness={0.95} roughness={0.18} />
              </mesh>
            ))}
          </group>

          {/* 5b. 2K PBR Anodized Flagship Motherboard Rear I/O Shield + Real 3D Gold Wi-Fi 7 SMA Jacks */}
          <group position={[rearIoZ, rearIoY, 0.004]}>
            {/* Recessed metallic EMI cutout frame */}
            <mesh>
              <boxGeometry args={[rearIoW + 0.03, rearIoH + 0.03, 0.014]} />
              <meshStandardMaterial color="#6e7787" metalness={0.9} roughness={0.28} />
            </mesh>
            {/* Ultra-crisp 640x1920 PBR Rear I/O Shield Faceplate (exact 1:3 aspect -> zero stretch!) */}
            <mesh position={[0, 0, 0.009]}>
              <planeGeometry args={[rearIoW, rearIoH]} />
              <meshPhysicalMaterial
                map={rearIoPbr.map}
                normalMap={rearIoPbr.normalMap}
                normalScale={new THREE.Vector2(0.75, 0.75)}
                roughnessMap={rearIoPbr.roughnessMap}
                metalness={0.82}
                roughness={0.42}
                clearcoat={0.18}
              />
            </mesh>
            {/* Real 3D Protruding Threaded Gold Coaxial Wi-Fi 7 SMA Connectors */}
            {[-0.155, -0.222].map((wy, idx) => (
              <group key={`sma-${idx}`} position={[rearIoW * 0.21, wy, 0.024]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.024, 0.024, 0.044, 6]} />
                  <meshStandardMaterial color="#d9ae43" metalness={0.96} roughness={0.18} />
                </mesh>
                <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.032, 16]} />
                  <meshStandardMaterial color="#eac45c" metalness={0.97} roughness={0.16} />
                </mesh>
              </group>
            ))}
          </group>

          {/* 5c. 1.5K PBR 7-Slot Ventilated PCIe Expansion Bay + Brushed Steel GPU Bracket & Clamp */}
          <group position={[rearPcieZ, rearPcieY, 0.004]}>
            <mesh>
              <boxGeometry args={[rearPcieW + 0.03, rearPcieH + 0.03, 0.014]} />
              <meshStandardMaterial color="#222731" metalness={0.75} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.009]}>
              <planeGeometry args={[rearPcieW, rearPcieH]} />
              <meshPhysicalMaterial
                map={rearPciePbr.map}
                normalMap={rearPciePbr.normalMap}
                normalScale={new THREE.Vector2(0.85, 0.85)}
                roughnessMap={rearPciePbr.roughnessMap}
                metalness={0.84}
                roughness={0.38}
                clearcoat={0.15}
              />
            </mesh>
            {/* Hinged Steel PCIe Security Latch Bar along right edge */}
            <mesh position={[rearPcieW * 0.47, 0, 0.016]}>
              <boxGeometry args={[0.075, rearPcieH - 0.04, 0.016]} />
              <meshStandardMaterial color="#2a303c" metalness={0.82} roughness={0.32} />
            </mesh>
          </group>

          {/* 5d. 1.5K PBR Rear PSU Exhaust Module (High-Contrast Hex Vent + 3D C14 Socket + I/O Switch) */}
          <group
            position={[rearPsuZ, rearPsuY, 0.005]}
            rotation={[0, 0, isDualChamber ? Math.PI / 2 : 0]}
          >
            <mesh>
              <boxGeometry args={[1.44, 0.82, 0.014]} />
              <meshStandardMaterial color="#252a35" metalness={0.76} roughness={0.38} />
            </mesh>
            <mesh position={[0, 0, 0.009]}>
              <planeGeometry args={[1.4, 0.78]} />
              <meshPhysicalMaterial
                map={rearPsuPbr.map}
                normalMap={rearPsuPbr.normalMap}
                normalScale={new THREE.Vector2(0.95, 0.95)}
                roughnessMap={rearPsuPbr.roughnessMap}
                metalness={0.82}
                roughness={0.4}
                clearcoat={0.12}
              />
            </mesh>
            {/* Real 3D Molded IEC C14 3-Prong AC Power Socket */}
            <group position={[-0.43, -0.02, 0.02]}>
              <mesh>
                <boxGeometry args={[0.25, 0.19, 0.024]} />
                <meshStandardMaterial color="#0b0c10" roughness={0.68} />
              </mesh>
              <mesh position={[0, 0, 0.006]}>
                <boxGeometry args={[0.2, 0.14, 0.016]} />
                <meshStandardMaterial color="#040507" roughness={0.92} />
              </mesh>
              {[-0.055, 0.055].map((px, i) => (
                <mesh key={i} position={[px, -0.028, 0.016]}>
                  <boxGeometry args={[0.02, 0.042, 0.018]} />
                  <meshStandardMaterial color="#dce2ec" metalness={0.96} roughness={0.16} />
                </mesh>
              ))}
              <mesh position={[0, 0.032, 0.016]}>
                <boxGeometry args={[0.02, 0.042, 0.018]} />
                <meshStandardMaterial color="#dce2ec" metalness={0.96} roughness={0.16} />
              </mesh>
            </group>
            {/* Real 3D Angled Two-Tone I/O Power Rocker Switch */}
            <group position={[-0.2, -0.02, 0.02]}>
              <mesh>
                <boxGeometry args={[0.13, 0.19, 0.022]} />
                <meshStandardMaterial color="#101218" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0, 0.014]} rotation={[0.18, 0, 0]}>
                <boxGeometry args={[0.095, 0.145, 0.024]} />
                <meshStandardMaterial color="#232833" roughness={0.42} metalness={0.25} />
              </mesh>
              <mesh position={[0, 0.036, 0.028]}>
                <boxGeometry args={[0.046, 0.012, 0.004]} />
                <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
              </mesh>
            </group>
          </group>

          {/* 5e. 4 Rear Knurled Thumbscrews securing both side panels */}
          <Thumbscrew position={[-W / 2 + 0.06, innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[-W / 2 + 0.06, -innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[W / 2 - 0.06, innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
          <Thumbscrew position={[W / 2 - 0.06, -innerH * 0.42, 0.022]} rotation={[Math.PI / 2, 0, 0]} />
        </group>

        {/* Real Hollow Spinning Rear Exhaust Fan mounted cleanly inside rear wall cutout */}
        <RealisticFan
          size={rearFanSize}
          depth={0.2}
          position={[0.145, rearFanY, rearFanZ]}
          rotation={[0, Math.PI / 2, 0]}
          spinning={fansSpinning}
          rgbMode={rgbMode}
          frameColor={fanFrameColor}
          bladeColor={fanBladeColor}
          phase={0.1}
        />
      </group>

      {/* === 6. PSU Shroud with Rubber GPU Cable Pass-Through Grommet (Generous Clearance above PSU Wire Grille!) === */}
      {!isDualChamber && (
        <group position={[-0.24, -H / 2 + 0.56, 0]}>
          <mesh position={[0, 0.44, 0]} receiveShadow>
            <boxGeometry args={[D - 0.62, 0.04, W - 0.16]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.16, 0.16)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.2}
              roughness={0.48}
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
              metalness={0.5}
              roughness={0.52}
            />
          </mesh>
          <mesh position={[D * 0.16, -0.02, W / 2 - 0.1]}>
            <boxGeometry args={[D * 0.52, isCompactCase ? 0.88 : 0.92, 0.04]} />
            <meshStandardMaterial
              map={chassisPbr.map}
              normalMap={chassisPbr.normalMap}
              normalScale={new THREE.Vector2(0.16, 0.16)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.2}
              roughness={0.48}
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
                frameColor={fanFrameColor}
                bladeColor={fanBladeColor}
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
                frameColor={fanFrameColor}
                bladeColor={fanBladeColor}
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
              normalScale={new THREE.Vector2(0.16, 0.16)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.2}
              roughness={0.48}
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
              frameColor={fanFrameColor}
              bladeColor={fanBladeColor}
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
              normalScale={new THREE.Vector2(0.16, 0.16)}
              roughnessMap={chassisPbr.roughnessMap}
              metalness={0.2}
              roughness={0.48}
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
              frameColor={fanFrameColor}
              bladeColor={fanBladeColor}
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
