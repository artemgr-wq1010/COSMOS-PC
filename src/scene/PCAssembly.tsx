import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PcBuild, SceneControlsState } from '../types/hardware';
import { GraphicsQuality, TemperatureUnit } from '../types/settings';
import { CaseModel } from './models/CaseModel';
import { CoolerModel } from './models/CoolerModel';
import { CpuModel } from './models/CpuModel';
import { GpuModel } from './models/GpuModel';
import { getMotherboardDimensions, MotherboardModel } from './models/MotherboardModel';
import { PsuModel } from './models/PsuModel';
import { RamModel } from './models/RamModel';
import { StorageModel } from './models/StorageModel';
import { getRgbColorHex } from './models/rgbUtils';
import { getBraidedCablePBR } from './textures';

interface PCAssemblyProps {
  build: PcBuild;
  controls: SceneControlsState;
  estimatedWattageW: number;
  quality: GraphicsQuality;
  temperatureUnit: TemperatureUnit;
}

/** Smoothly lerps a child group toward target position */
const AnimatedSlot: React.FC<{
  target: [number, number, number];
  children: React.ReactNode;
}> = ({ target, children }) => {
  const ref = useRef<THREE.Group>(null);
  const initialized = useRef(false);

  useFrame((_, delta) => {
    if (!ref.current) return;
    if (!initialized.current) {
      // Subtle mount slide-in from slightly outward +Z
      ref.current.position.set(target[0], target[1], target[2] + 0.65);
      initialized.current = true;
      return;
    }
    const factor = Math.min(1, delta * 6.5);
    ref.current.position.x = THREE.MathUtils.lerp(ref.current.position.x, target[0], factor);
    ref.current.position.y = THREE.MathUtils.lerp(ref.current.position.y, target[1], factor);
    ref.current.position.z = THREE.MathUtils.lerp(ref.current.position.z, target[2], factor);
  });

  return <group ref={ref}>{children}</group>;
};

export const PCAssembly: React.FC<PCAssemblyProps> = ({
  build,
  controls,
  estimatedWattageW,
  quality,
  temperatureUnit,
}) => {
  const { cpu, gpu, motherboard, ram, cooler, storage, psu, pcCase } = build;
  const { viewMode, inspectTarget, sideGlassOpen, exploded, rgbMode, fansSpinning } = controls;

  // ==================== SINGLE COMPONENT INSPECT MODE ====================
  if (viewMode === 'inspect') {
    const inspectContent = () => {
      switch (inspectTarget) {
        case 'gpu':
          return gpu ? (
            <group rotation={[0.12, -0.35, 0]}>
              <GpuModel
                gpu={gpu}
                fansSpinning={fansSpinning}
                rgbMode={rgbMode}
                quality={quality}
                inspectMode
              />
            </group>
          ) : null;
        case 'cpu':
          return cpu ? (
            <group rotation={[-0.25, 0.3, 0]}>
              <CpuModel cpu={cpu} inspectMode />
            </group>
          ) : null;
        case 'motherboard':
          return motherboard ? (
            <group rotation={[0, 0.15, 0]}>
              <MotherboardModel
                motherboard={motherboard}
                rgbMode={rgbMode}
                quality={quality}
                inspectMode
              />
            </group>
          ) : null;
        case 'ram':
          return ram ? (
            <group rotation={[0.2, -0.45, 0]}>
              <RamModel ram={ram} rgbMode={rgbMode} inspectMode />
            </group>
          ) : null;
        case 'cooler':
          return cooler ? (
            <group rotation={[0.1, -0.35, 0]}>
              <CoolerModel
                cooler={cooler}
                fansSpinning={fansSpinning}
                rgbMode={rgbMode}
                cpuName={cpu?.shortName}
                temperatureUnit={temperatureUnit}
                inspectMode
              />
            </group>
          ) : null;
        case 'storage':
          return storage ? (
            <group
              rotation={
                storage.formFactor === '3.5-inch' ? [0.42, -0.52, 0] : [-0.35, 0.25, 0]
              }
            >
              <StorageModel storage={storage} inspectMode />
            </group>
          ) : null;
        case 'psu':
          return psu ? (
            <group rotation={[0.18, -0.42, 0]}>
              <PsuModel psu={psu} fansSpinning={fansSpinning} inspectMode />
            </group>
          ) : null;
        case 'case':
          return pcCase ? (
            <CaseModel
              pcCase={pcCase}
              sideGlassOpen={sideGlassOpen}
              fansSpinning={fansSpinning}
              rgbMode={rgbMode}
              cpuShort={cpu?.shortName}
              gpuShort={gpu?.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')}
              wattage={estimatedWattageW}
              temperatureUnit={temperatureUnit}
              inspectMode
            />
          ) : null;
      }
    };

    return <group position={[0, 0, 0]}>{inspectContent()}</group>;
  }

  // ==================== FULL PC ASSEMBLY MODE ====================
  // Use selected case dimensions or sensible mid-tower reference when no case is chosen
  const W = pcCase ? pcCase.dimensionsMm[0] / 100 : 2.35;
  const H = pcCase ? pcCase.dimensionsMm[1] / 100 : 4.7;
  const D = pcCase ? pcCase.dimensionsMm[2] / 100 : 4.6;
  const isDualChamber =
    pcCase?.designStyle === 'aquarium' || pcCase?.designStyle === 'hyte-y70';

  const mbDims = motherboard ? getMotherboardDimensions(motherboard.formFactor) : { w: 2.44, h: 3.05 };
  const isItx = motherboard?.formFactor === 'ITX';

  // Motherboard mounting reference inside case (compact Mini-Towers raise board slightly for extra GPU clearance)
  const isCompactCase = H < 4.0;
  const mbZ = -W / 2 + (isDualChamber ? 1.01 : 0.3);
  const mbX = -D / 2 + mbDims.w / 2 + 0.16;
  const mbY = H / 2 - mbDims.h / 2 - (isCompactCase ? 0.36 : 0.56);

  // Socket & component mount points relative to motherboard (matches ITX layout accurately!)
  const cpuSocketLocalX = isItx ? -0.06 : -0.18;
  const cpuSocketLocalY = isItx ? 0.06 : mbDims.h * 0.21;

  const cpuX = mbX + cpuSocketLocalX;
  const cpuY = mbY + cpuSocketLocalY;
  const cpuZ = mbZ + 0.06;

  const ramX = mbX + mbDims.w * (isItx ? 0.3 : 0.25);
  const ramY = isItx ? mbY + 0.04 : cpuY;
  const ramZ = mbZ + 0.06;

  const gpuX = -D / 2 + 0.1;
  const gpuY = mbY - mbDims.h * (isItx ? 0.36 : 0.11) - 0.18;
  const gpuZ = mbZ + 0.68;

  // Exact physical mounting for M.2 (on motherboard), 2.5" SATA SSD (flat on PSU shroud / floor sled),
  // and 3.5" HDD (under PSU shroud front drive cage in classic cases, or upper rear dual-chamber cage in aquariums)
  let storageX = mbX + 0.02;
  let storageY = mbY - mbDims.h * (isItx ? 0.2 : 0.02);
  let storageZ = mbZ + 0.095;
  let storageRot: [number, number, number] = [0, 0, 0];

  if (storage?.formFactor === '2.5-inch') {
    if (isDualChamber) {
      // Mounted flat on a sleek 2.5" floor sled in the main showcase chamber (zero clipping)
      storageX = 0.2;
      storageY = -H / 2 + 0.145;
      storageZ = 0.46;
      storageRot = [-Math.PI / 2, 0, 0];
    } else {
      // Mounted flat right on top of the PSU shroud (authentic Corsair 4000D / Mid-Tower SSD tray)
      const shroudTop = isCompactCase ? 0.9 : 0.98;
      storageX = D * (isCompactCase ? 0.19 : 0.14);
      storageY = -H / 2 + shroudTop + 0.055;
      storageZ = 0.1;
      storageRot = [-Math.PI / 2, 0, 0];
    }
  } else if (storage?.formFactor === '3.5-inch') {
    if (isDualChamber) {
      // Mounted vertically inside the upper rear dual-chamber HDD cage above the PSU
      storageX = -D / 2 + 0.92;
      storageY = H / 2 - 1.15;
      storageZ = -W / 2 + 0.48;
      storageRot = [Math.PI / 2, 0, 0];
    } else {
      // Mounted transversely in the front lower 3.5" HDD cage beneath the PSU shroud
      storageX = D / 2 - 0.96;
      storageY = -H / 2 + 0.24;
      storageZ = 0.0;
      storageRot = [0, Math.PI / 2, 0];
    }
  }

  const psuLen = psu ? psu.lengthMm / 100 : 1.4;
  const psuX = -D / 2 + psuLen / 2 + 0.12;
  const psuY = isDualChamber ? -H / 2 + 0.98 : -H / 2 + (isCompactCase ? 0.47 : 0.51);
  const psuZ = isDualChamber ? -W / 2 + 0.51 : 0.02;

  // AIO Radiator offset from CPU socket to top interior of case (centered cleanly clear of front fans & rear wall!)
  const radiatorOffset: [number, number, number] = [
    -0.14 - cpuX,
    H / 2 - 0.24 - cpuY,
    (isDualChamber ? 0.46 : 0.05) - (cpuZ + 0.06),
  ];

  // Exploded view offsets (clean architectural separation along Z / Y / X)
  const exp = exploded ? 1 : 0;
  const caseTarget: [number, number, number] = [0, 0, -exp * 1.15];
  const mbTarget: [number, number, number] = [mbX, mbY, mbZ + exp * 0.4];
  const cpuTarget: [number, number, number] = [cpuX, cpuY, cpuZ + exp * 1.2];
  const coolerTarget: [number, number, number] = [
    cpuX,
    cpuY + (cooler?.type.startsWith('aio-') ? exp * 0.9 : 0),
    cpuZ + 0.06 + exp * 2.1,
  ];
  const ramTarget: [number, number, number] = [ramX + exp * 0.45, ramY, ramZ + exp * 1.45];
  const storageTarget: [number, number, number] =
    storage?.formFactor === '3.5-inch'
      ? isDualChamber
        ? [storageX, storageY + exp * 0.35, storageZ - exp * 1.15]
        : [storageX + exp * 0.55, storageY - exp * 0.75, storageZ + exp * 1.35]
      : storage?.formFactor === '2.5-inch'
        ? [storageX + exp * 0.45, storageY + exp * 0.25, storageZ + exp * 1.45]
        : [storageX, storageY, storageZ + exp * 1.35];
  const gpuTarget: [number, number, number] = [gpuX, gpuY - exp * 0.35, gpuZ + exp * 2.15];
  const psuTarget: [number, number, number] = isDualChamber
    ? [psuX - exp * 0.35, psuY, psuZ - exp * 1.15]
    : [psuX - exp * 0.4, psuY - exp * 0.9, psuZ + exp * 0.75];

  // Exact rubber grommet positions matching CaseModel.tsx so EVERY cable terminates cleanly inside a grommet!
  const trayZ = -W / 2 + (isDualChamber ? 0.96 : 0.24);
  const sideFanSize = Math.min(1.04, (H - 0.72) / 3 - 0.05);
  const sideFanX = D / 2 - 0.72;
  const dualTrayRightEdge = sideFanX - sideFanSize / 2 - 0.06;
  const grommetRightX = dualTrayRightEdge - 0.22;
  const grommetTopX = -D / 2 + 0.72;
  const grommetTopY = H / 2 - 0.42;
  const grommetBotY = -H / 2 + (isDualChamber ? 0.38 : 1.08);

  // Full realistic internal PC wiring harness (24-pin ATX, GPU power + plug + comb, 8-pin EPS,
  // USB 3.0, HD Audio, Front Panel Power/LED, CPU_FAN PWM, Rear Fan PWM, SATA data!)
  const wiring = useMemo(() => {
    const makeTube = (pts: [number, number, number][], r: number, segs = 22) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      return new THREE.TubeGeometry(curve, segs, r, 10, false);
    };

    // 1. 24-pin ATX main power bundle (starts in header -> curves directly into right tray grommet)
    const atxStart: [number, number, number] = [mbX + mbDims.w / 2 - 0.09, cpuY - 0.14, mbZ + 0.1];
    const atxMid: [number, number, number] = [
      (atxStart[0] + grommetRightX) * 0.5 + 0.06,
      (atxStart[1] + H * 0.16) * 0.5,
      mbZ + 0.24,
    ];
    const atxEnd: [number, number, number] = [grommetRightX, H * 0.16, trayZ - 0.06];
    const atxGeo = makeTube([atxStart, atxMid, atxEnd], 0.054, 24);

    // 2. 8-pin EPS CPU power cable (top-left of motherboard -> straight into top-left tray grommet)
    const epsStart: [number, number, number] = [
      mbX - mbDims.w * 0.24,
      mbY + mbDims.h / 2 - 0.08,
      mbZ + 0.09,
    ];
    const epsMid: [number, number, number] = [
      (epsStart[0] + grommetTopX) * 0.5,
      Math.max(epsStart[1], grommetTopY) + 0.12,
      mbZ + 0.15,
    ];
    const epsEnd: [number, number, number] = [grommetTopX, grommetTopY, trayZ - 0.06];
    const epsGeo = makeTube([epsStart, epsMid, epsEnd], 0.03, 18);

    // 3. GPU power cable (molded plug in GPU socket -> smooth arc -> directly into lower tray grommet OR PSU shroud cutout!)
    let gpuCableGeo1: THREE.TubeGeometry | null = null;
    let gpuCableGeo2: THREE.TubeGeometry | null = null;
    let gpuPlugPos: [number, number, number] | null = null;
    let gpuCombPos: [number, number, number] | null = null;
    if (gpu && gpu.powerConnector !== 'none') {
      const len = gpu.lengthMm / 100;
      const thick = Math.max(0.36, gpu.slots * 0.19);
      const depth = Math.min(1.42, Math.max(1.06, 1.0 + (gpu.slots - 2.0) * 0.24));
      const pX = gpuX + len * 0.78;
      const pY = gpuY + thick * 0.14;
      const pZ = gpuZ + depth * 0.51;
      gpuPlugPos = [pX, pY, pZ + 0.03];

      const targetEnd: [number, number, number] = isDualChamber
        ? [grommetRightX, -H * 0.18, trayZ - 0.06]
        : [0.04, -H / 2 + 0.9, 0.34];

      const mid1: [number, number, number] = [pX, pY - 0.16, pZ + 0.22];
      const mid2: [number, number, number] = isDualChamber
        ? [(pX + targetEnd[0]) * 0.52, (pY + targetEnd[1]) * 0.58 - 0.12, (pZ + trayZ) * 0.5 + 0.18]
        : [(pX + targetEnd[0]) * 0.55, (pY + targetEnd[1]) * 0.52, pZ * 0.65 + 0.16];

      gpuCombPos = [mid1[0], mid1[1] - 0.08, mid1[2] - 0.02];
      gpuCableGeo1 = makeTube([[pX - 0.022, pY, pZ + 0.02], [mid1[0] - 0.02, mid1[1], mid1[2]], [mid2[0] - 0.015, mid2[1], mid2[2]], targetEnd], 0.026, 26);
      gpuCableGeo2 = makeTube([[pX + 0.022, pY, pZ + 0.02], [mid1[0] + 0.02, mid1[1], mid1[2]], [mid2[0] + 0.015, mid2[1], mid2[2]], targetEnd], 0.026, 26);
    }

    // 4. Thick sleeved USB 3.0 internal header cable (motherboard right-lower edge -> lower-right tray grommet)
    const usb3Geo = makeTube(
      [
        [mbX + mbDims.w / 2 - 0.1, mbY - mbDims.h * 0.14, mbZ + 0.08],
        [(mbX + mbDims.w / 2 + grommetRightX) * 0.5, mbY - mbDims.h * 0.18, mbZ + 0.18],
        [grommetRightX, -H * 0.18 + 0.14, trayZ - 0.05],
      ],
      0.024,
      16
    );

    // 5. Realistic thin micro-wires along bottom motherboard headers (HD Audio, USB 2.0, Front Panel Power/LED)
    const mbBottomY = mbY - mbDims.h / 2 + 0.06;
    const audioWire = makeTube(
      [
        [mbX - mbDims.w * 0.36, mbBottomY, mbZ + 0.05],
        [mbX - mbDims.w * 0.34, (mbBottomY + grommetBotY) * 0.5, mbZ + 0.11],
        [-D / 2 + 1.0, grommetBotY, trayZ - 0.05],
      ],
      0.013,
      14
    );
    const usb2Wire = makeTube(
      [
        [mbX - 0.06, mbBottomY, mbZ + 0.05],
        [mbX - 0.04, (mbBottomY + grommetBotY) * 0.5, mbZ + 0.12],
        [-D / 2 + 1.14, grommetBotY, trayZ - 0.05],
      ],
      0.013,
      14
    );
    const fpanelWire1 = makeTube(
      [
        [mbX + mbDims.w * 0.28, mbBottomY, mbZ + 0.05],
        [mbX + mbDims.w * 0.3, (mbBottomY + grommetBotY) * 0.5, mbZ + 0.12],
        [-D / 2 + 1.82, grommetBotY, trayZ - 0.05],
      ],
      0.011,
      14
    );
    const fpanelWire2 = makeTube(
      [
        [mbX + mbDims.w * 0.34, mbBottomY, mbZ + 0.05],
        [mbX + mbDims.w * 0.36, (mbBottomY + grommetBotY) * 0.5, mbZ + 0.1],
        [-D / 2 + 1.9, grommetBotY, trayZ - 0.05],
      ],
      0.01,
      14
    );

    // 6. Thin CPU_FAN / AIO_PUMP PWM lead tucked cleanly from cooler block to top motherboard header
    const pwmWire = makeTube(
      [
        [cpuX + 0.18, cpuY + 0.22, mbZ + 0.1],
        [cpuX + 0.34, cpuY + 0.44, mbZ + 0.13],
        [mbX + 0.22, mbY + mbDims.h / 2 - 0.14, mbZ + 0.06],
      ],
      0.009,
      14
    );

    // 7. Rear exhaust fan thin PWM lead tucked neatly toward top-left motherboard SYS_FAN header
    const rearFanWire = makeTube(
      [
        [-D / 2 + 0.18, Math.min(H * 0.17, H / 2 - 0.85) - 0.46, isDualChamber ? 0.12 : -0.1],
        [-D / 2 + 0.28, mbY + mbDims.h * 0.1, mbZ + 0.08],
        [mbX - mbDims.w * 0.32, mbY + mbDims.h * 0.04, mbZ + 0.05],
      ],
      0.009,
      14
    );

    // 8. Flat SATA Data cable when a 2.5" SATA SSD or 3.5" HDD is installed
    let sataDataWire: THREE.TubeGeometry | null = null;
    if (storage && storage.formFactor !== 'M.2') {
      sataDataWire = makeTube(
        [
          [mbX + mbDims.w / 2 - 0.09, mbY - mbDims.h * 0.26, mbZ + 0.06],
          [(mbX + mbDims.w / 2 + grommetRightX) * 0.5, mbY - mbDims.h * 0.28, mbZ + 0.14],
          [grommetRightX, -H * 0.18 - 0.12, trayZ - 0.05],
        ],
        0.015,
        14
      );
    }

    return {
      atxGeo,
      atxMid,
      epsGeo,
      gpuCableGeo1,
      gpuCableGeo2,
      gpuPlugPos,
      gpuCombPos,
      usb3Geo,
      thinWires: [audioWire, usb2Wire, fpanelWire1, fpanelWire2, pwmWire, rearFanWire],
      sataDataWire,
    };
  }, [
    mbX,
    mbY,
    mbZ,
    mbDims.w,
    mbDims.h,
    cpuX,
    cpuY,
    gpu,
    gpuX,
    gpuY,
    gpuZ,
    storage,
    isDualChamber,
    grommetRightX,
    grommetTopX,
    grommetTopY,
    grommetBotY,
    trayZ,
    H,
    D,
  ]);

  const internalLightColor = getRgbColorHex(rgbMode, '#a5b4fc');
  const cablePbr = useMemo(() => getBraidedCablePBR('#16181e'), []);

  return (
    <group position={[0, 0.08, 0]}>
      {/* Soft interior ambient accent point light reflecting off metal & glass */}
      {rgbMode !== 'off' && (
        <pointLight
          position={[0.2, 0.35, 0.55]}
          color={internalLightColor}
          intensity={1.6}
          distance={5.5}
          decay={2}
        />
      )}

      {/* Case */}
      {pcCase && (
        <AnimatedSlot key={pcCase.id} target={caseTarget}>
          <CaseModel
            pcCase={pcCase}
            sideGlassOpen={sideGlassOpen || exploded}
            fansSpinning={fansSpinning}
            rgbMode={rgbMode}
            cpuShort={cpu?.shortName}
            gpuShort={gpu?.name.replace(/^(NVIDIA GeForce |AMD Radeon |Intel )/, '')}
            wattage={estimatedWattageW}
            temperatureUnit={temperatureUnit}
          />
        </AnimatedSlot>
      )}

      {/* Motherboard */}
      {motherboard && (
        <AnimatedSlot target={mbTarget}>
          <MotherboardModel
            motherboard={motherboard}
            rgbMode={rgbMode}
            quality={quality}
          />
        </AnimatedSlot>
      )}

      {/* CPU */}
      {cpu && (
        <AnimatedSlot target={cpuTarget}>
          <CpuModel cpu={cpu} />
        </AnimatedSlot>
      )}

      {/* RAM */}
      {ram && (
        <AnimatedSlot target={ramTarget}>
          <RamModel ram={ram} rgbMode={rgbMode} />
        </AnimatedSlot>
      )}

      {/* Storage SSD / HDD */}
      {storage && (
        <AnimatedSlot
          key={`${storage.id}-${pcCase?.id ?? 'nocase'}`}
          target={storageTarget}
        >
          <group rotation={storageRot}>
            <StorageModel storage={storage} />
          </group>
        </AnimatedSlot>
      )}

      {/* CPU Cooler */}
      {cooler && (
        <AnimatedSlot key={cooler.id} target={coolerTarget}>
          <CoolerModel
            cooler={cooler}
            fansSpinning={fansSpinning}
            rgbMode={rgbMode}
            cpuName={cpu?.shortName}
            temperatureUnit={temperatureUnit}
            radiatorOffset={radiatorOffset}
          />
        </AnimatedSlot>
      )}

      {/* GPU */}
      {gpu && (
        <AnimatedSlot key={gpu.id} target={gpuTarget}>
          <GpuModel
            gpu={gpu}
            fansSpinning={fansSpinning}
            rgbMode={rgbMode}
            quality={quality}
          />
        </AnimatedSlot>
      )}

      {/* PSU (mounted sideways in dual-chamber aquarium / HYTE cases, flat in classic shrouds) */}
      {psu && (
        <AnimatedSlot key={`${psu.id}-${isDualChamber ? 'dc' : 'std'}`} target={psuTarget}>
          <group rotation={isDualChamber ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}>
            <PsuModel psu={psu} fansSpinning={fansSpinning} />
          </group>
        </AnimatedSlot>
      )}

      {/* Complete Realistic Internal PC Wiring Harness (zero floating ends — every cable enters a rubber grommet!) */}
      {!exploded && motherboard && psu && (
        <group>
          {/* 24-pin ATX Braided Cable + Cable Comb */}
          <mesh geometry={wiring.atxGeo} castShadow>
            <meshStandardMaterial
              map={cablePbr.map}
              normalMap={cablePbr.normalMap}
              normalScale={new THREE.Vector2(0.9, 0.9)}
              roughnessMap={cablePbr.roughnessMap}
              roughness={0.86}
              metalness={0.15}
            />
          </mesh>
          <mesh position={wiring.atxMid}>
            <boxGeometry args={[0.04, 0.16, 0.14]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.3} roughness={0.6} />
          </mesh>

          {/* 8-pin EPS CPU Power Cable */}
          <mesh geometry={wiring.epsGeo}>
            <meshStandardMaterial
              map={cablePbr.map}
              normalMap={cablePbr.normalMap}
              normalScale={new THREE.Vector2(0.85, 0.85)}
              roughnessMap={cablePbr.roughnessMap}
              roughness={0.86}
              metalness={0.15}
            />
          </mesh>

          {/* GPU Braided Twin Power Cables + Molded Plug + Cable Comb */}
          {wiring.gpuCableGeo1 && wiring.gpuCableGeo2 && (
            <>
              <mesh geometry={wiring.gpuCableGeo1} castShadow>
                <meshStandardMaterial
                  map={cablePbr.map}
                  normalMap={cablePbr.normalMap}
                  normalScale={new THREE.Vector2(0.9, 0.9)}
                  roughnessMap={cablePbr.roughnessMap}
                  roughness={0.86}
                  metalness={0.15}
                />
              </mesh>
              <mesh geometry={wiring.gpuCableGeo2} castShadow>
                <meshStandardMaterial
                  map={cablePbr.map}
                  normalMap={cablePbr.normalMap}
                  normalScale={new THREE.Vector2(0.9, 0.9)}
                  roughnessMap={cablePbr.roughnessMap}
                  roughness={0.86}
                  metalness={0.15}
                />
              </mesh>
              {wiring.gpuPlugPos && (
                <mesh position={wiring.gpuPlugPos}>
                  <boxGeometry args={[0.16, 0.1, 0.08]} />
                  <meshStandardMaterial color="#0b0c0f" metalness={0.25} roughness={0.62} />
                </mesh>
              )}
              {wiring.gpuCombPos && (
                <mesh position={wiring.gpuCombPos}>
                  <boxGeometry args={[0.14, 0.032, 0.075]} />
                  <meshStandardMaterial color="#12141a" metalness={0.35} roughness={0.55} />
                </mesh>
              )}
            </>
          )}

          {/* USB 3.0 Thick Internal Header Cable */}
          <mesh geometry={wiring.usb3Geo}>
            <meshStandardMaterial color="#121419" roughness={0.72} metalness={0.18} />
          </mesh>

          {/* Fine Internal Leads (HD Audio, USB 2.0, Front Panel Power/LED, CPU_FAN & Rear Fan PWM) */}
          {wiring.thinWires.map((geo, idx) => (
            <mesh key={`tw-${idx}`} geometry={geo}>
              <meshStandardMaterial color="#101216" roughness={0.78} metalness={0.12} />
            </mesh>
          ))}

          {/* SATA Data Lead when 2.5" SSD or 3.5" HDD is installed */}
          {wiring.sataDataWire && (
            <mesh geometry={wiring.sataDataWire}>
              <meshStandardMaterial color="#15171d" roughness={0.65} metalness={0.2} />
            </mesh>
          )}
        </group>
      )}
    </group>
  );
};
