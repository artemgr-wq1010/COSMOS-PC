import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PcBuild, SceneControlsState } from '../types/hardware';
import { GraphicsQuality, TemperatureUnit } from '../types/settings';
import { CaseModel } from './models/CaseModel';
import { getCaseLayoutMetrics } from './models/caseLayout';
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
  const m = getCaseLayoutMetrics(pcCase);
  const {
    W,
    H,
    D,
    isDualChamber,
    isCompactCase,
    trayZ,
    grommetRightX,
    grommetTopX,
    grommetTopY,
    grommetBotY,
    sideFanX,
    sideFanZ,
    sideFanSize,
    rearFanY,
    rearFanZ,
  } = m;

  const mbDims = motherboard ? getMotherboardDimensions(motherboard.formFactor) : { w: 2.44, h: 3.05 };
  const isItx = motherboard?.formFactor === 'ITX';

  // Motherboard mounting reference inside case
  const mbZ = -W / 2 + (isDualChamber ? 1.01 : 0.3);
  const mbX = -D / 2 + mbDims.w / 2 + 0.16;
  const mbY = H / 2 - mbDims.h / 2 - (isCompactCase ? 0.36 : 0.56);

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

  // Storage mounting (M.2 / 2.5" SATA SSD / 3.5" HDD)
  let storageX = mbX + 0.02;
  let storageY = mbY - mbDims.h * (isItx ? 0.2 : 0.02);
  let storageZ = mbZ + 0.095;
  let storageRot: [number, number, number] = [0, 0, 0];

  if (storage?.formFactor === '2.5-inch') {
    if (isDualChamber) {
      storageX = 0.2;
      storageY = -H / 2 + 0.145;
      storageZ = 0.46;
      storageRot = [-Math.PI / 2, 0, 0];
    } else {
      const shroudTop = 1.01;
      // Mount 2.5" SSD sled cleanly near front-right of PSU shroud (clear of GPU cable grommet & anti-sag pillar)
      const shroudRightEdge = -0.24 + (D - 0.62) / 2;
      storageX = Math.max(0.28, shroudRightEdge - 0.64);
      storageY = -H / 2 + shroudTop + 0.055;
      storageZ = 0.08;
      storageRot = [-Math.PI / 2, 0, 0];
    }
  } else if (storage?.formFactor === '3.5-inch') {
    if (isDualChamber) {
      storageX = -D / 2 + 0.92;
      storageY = H / 2 - 1.15;
      storageZ = -W / 2 + 0.48;
      storageRot = [Math.PI / 2, 0, 0];
    } else {
      storageX = D / 2 - 0.96;
      storageY = -H / 2 + 0.24;
      storageZ = 0.0;
      storageRot = [0, Math.PI / 2, 0];
    }
  }

  const psuLen = psu ? psu.lengthMm / 100 : 1.4;
  const psuX = -D / 2 + psuLen / 2 + 0.12;
  const psuY = isDualChamber ? -H / 2 + 0.98 : -H / 2 + 0.49;
  const psuZ = isDualChamber ? -W / 2 + 0.51 : 0.02;

  // AIO Radiator offset from CPU socket to top interior of case
  const radiatorOffset: [number, number, number] = [
    -0.14 - cpuX,
    H / 2 - 0.24 - cpuY,
    (isDualChamber ? 0.46 : 0.05) - (cpuZ + 0.06),
  ];

  // Exploded view offsets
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

  // Telescoping aluminum GPU Anti-Sag Support Post for heavy flagship GPUs
  const antiSagPillar = useMemo(() => {
    if (!gpu || !pcCase || gpu.slots < 2.6 || gpu.lengthMm < 285) return null;
    const len = gpu.lengthMm / 100;
    const thick = Math.max(0.36, gpu.slots * 0.19);
    const depth = Math.min(1.42, Math.max(1.06, 1.0 + (gpu.slots - 2.0) * 0.24));
    const topY = gpuY - thick * 0.46;
    const floorY = isDualChamber ? -H / 2 + 0.07 : -H / 2 + 1.01;
    const postH = topY - floorY;
    if (postH < 0.22) return null;
    let px = Math.min(D / 2 - 0.55, gpuX + len - 0.24);
    const pz = gpuZ + depth * 0.36;
    // Never stand on or clip a 2.5" SATA SSD mounted on the PSU shroud / floor sled!
    if (storage?.formFactor === '2.5-inch') {
      const ssdHalfX = 0.62;
      const ssdHalfZ = 0.48;
      if (Math.abs(px - storageX) < ssdHalfX && Math.abs(pz - storageZ) < ssdHalfZ) {
        const leftCandidate = storageX - ssdHalfX - 0.04;
        const rightCandidate = storageX + ssdHalfX + 0.04;
        if (leftCandidate >= gpuX + 0.55) {
          px = leftCandidate;
        } else if (rightCandidate <= gpuX + len - 0.12 && rightCandidate <= D / 2 - 0.45) {
          px = rightCandidate;
        } else {
          return null;
        }
      }
    }
    return {
      x: px,
      y: floorY + postH / 2,
      z: pz,
      h: postH,
    };
  }, [gpu, pcCase, gpuX, gpuY, gpuZ, isDualChamber, H, D, storage, storageX, storageZ]);

  // ==================== FULL REALISTIC INTERNAL PC WIRING HARNESS ====================
  const wiring = useMemo(() => {
    const makeTube = (pts: [number, number, number][], r: number, segs = 22) => {
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
      return new THREE.TubeGeometry(curve, segs, r, 10, false);
    };

    const mbRightX = mbX + mbDims.w / 2 - 0.09;
    const mbBottomY = mbY - mbDims.h / 2 + 0.06;
    const mbTopY = mbY + mbDims.h / 2 - 0.08;

    // 1. Individually-Combed 24-Pin ATX Flat Braided Ribbon (5 parallel strands + plug + 2 combs!)
    const atxStrands: THREE.TubeGeometry[] = [];
    const atxBaseY = cpuY - 0.14;
    const atxMidX = (mbRightX + grommetRightX) * 0.5 + 0.05;
    const atxMidY = (atxBaseY + H * 0.16) * 0.5;
    const atxMidZ = mbZ + 0.23;
    for (let s = -2; s <= 2; s++) {
      const dy = s * 0.052;
      atxStrands.push(
        makeTube(
          [
            [mbRightX, atxBaseY + dy, mbZ + 0.09],
            [mbRightX + 0.12, atxBaseY + dy, mbZ + 0.22],
            [atxMidX, atxMidY + dy * 0.92, atxMidZ],
            [grommetRightX, H * 0.16 + dy * 0.78, trayZ - 0.06],
          ],
          0.0155,
          22
        )
      );
    }
    const atxPlugPos: [number, number, number] = [mbRightX, atxBaseY, mbZ + 0.1];
    const atxComb1Pos: [number, number, number] = [mbRightX + 0.12, atxBaseY, mbZ + 0.215];
    const atxComb2Pos: [number, number, number] = [atxMidX, atxMidY, atxMidZ];

    // 2. Dual 8-Pin EPS CPU Power Braided Cables + Molded Plugs + Comb
    const epsStartX = mbX - mbDims.w * 0.24;
    const epsStrands: THREE.TubeGeometry[] = [-0.042, 0.042].map((dx) =>
      makeTube(
        [
          [epsStartX + dx, mbTopY, mbZ + 0.09],
          [(epsStartX + grommetTopX) * 0.5 + dx * 0.8, Math.max(mbTopY, grommetTopY) + 0.14, mbZ + 0.16],
          [grommetTopX + dx * 0.75, grommetTopY, trayZ - 0.06],
        ],
        0.017,
        18
      )
    );
    const epsPlugPos: [number, number, number] = [epsStartX, mbTopY, mbZ + 0.095];

    // 3. Multi-Strand Combed GPU Power Harness (3 or 4 parallel braided strands + molded plug + 2 combs!)
    const gpuStrands: THREE.TubeGeometry[] = [];
    let gpuPlugPos: [number, number, number] | null = null;
    let gpuComb1Pos: [number, number, number] | null = null;
    let gpuComb2Pos: [number, number, number] | null = null;
    if (gpu && gpu.powerConnector !== 'none') {
      const len = gpu.lengthMm / 100;
      const thick = Math.max(0.36, gpu.slots * 0.19);
      const depth = Math.min(1.42, Math.max(1.06, 1.0 + (gpu.slots - 2.0) * 0.24));
      const pX = gpuX + len * 0.78;
      const pY = gpuY + thick * 0.14;
      const pZ = gpuZ + depth * 0.51;
      gpuPlugPos = [pX, pY, pZ + 0.032];

      const targetEnd: [number, number, number] = isDualChamber
        ? [grommetRightX, -H * 0.18, trayZ - 0.06]
        : [0.04, -H / 2 + 0.97, 0.34];

      const mid1: [number, number, number] = [pX, pY - 0.17, pZ + 0.21];
      const mid2: [number, number, number] = isDualChamber
        ? [(pX + targetEnd[0]) * 0.54, (pY + targetEnd[1]) * 0.56 - 0.1, (pZ + trayZ) * 0.5 + 0.18]
        : [(pX + targetEnd[0]) * 0.55, (pY + targetEnd[1]) * 0.52, pZ * 0.65 + 0.16];

      gpuComb1Pos = [mid1[0], mid1[1] - 0.04, mid1[2] - 0.01];
      gpuComb2Pos = [mid2[0], mid2[1], mid2[2]];

      const offsets =
        gpu.powerConnector === '3x8-pin' || gpu.powerConnector === '12VHPWR'
          ? [-0.045, -0.015, 0.015, 0.045]
          : [-0.03, 0, 0.03];
      for (const ox of offsets) {
        gpuStrands.push(
          makeTube(
            [
              [pX + ox, pY, pZ + 0.02],
              [mid1[0] + ox * 0.95, mid1[1], mid1[2]],
              [mid2[0] + ox * 0.85, mid2[1], mid2[2]],
              [targetEnd[0] + ox * 0.6, targetEnd[1], targetEnd[2]],
            ],
            0.0135,
            26
          )
        );
      }
    }

    // 4. Thick Sleeved USB 3.0 19-Pin Internal Cable + Blue-Accented Plug
    const usb3PlugPos: [number, number, number] = [mbRightX, mbY - mbDims.h * 0.14, mbZ + 0.085];
    const usb3Geo = makeTube(
      [
        [mbRightX, mbY - mbDims.h * 0.14, mbZ + 0.09],
        [(mbRightX + grommetRightX) * 0.5 + 0.03, mbY - mbDims.h * 0.17, mbZ + 0.19],
        [grommetRightX, -H * 0.18 + 0.14, trayZ - 0.05],
      ],
      0.023,
      18
    );

    // 5. Internal Front-Panel USB-C Type-E Key-A Cable + Silver Plug
    const usbcPlugPos: [number, number, number] = [mbRightX, mbY - mbDims.h * 0.05, mbZ + 0.075];
    const usbcGeo = makeTube(
      [
        [mbRightX, mbY - mbDims.h * 0.05, mbZ + 0.08],
        [(mbRightX + grommetRightX) * 0.5, mbY - mbDims.h * 0.06, mbZ + 0.16],
        [grommetRightX, H * 0.16 - 0.2, trayZ - 0.05],
      ],
      0.015,
      16
    );

    // 6. Rich Bottom-Edge Micro-Wiring Loom (HD Audio, 2x USB 2.0, 4x Front-Panel Leads, 5V ARGB)
    const dupontPlugs: [number, number, number][] = [];
    const thinWires: { geo: THREE.TubeGeometry; color: string }[] = [];

    const addBottomLead = (
      xLocalFrac: number,
      grommetX: number,
      radius: number,
      zArc: number,
      color = '#101216',
      addPlug = true
    ) => {
      const sx = mbX + mbDims.w * xLocalFrac;
      if (addPlug) dupontPlugs.push([sx, mbBottomY, mbZ + 0.058]);
      thinWires.push({
        color,
        geo: makeTube(
          [
            [sx, mbBottomY, mbZ + 0.052],
            [(sx + grommetX) * 0.5, (mbBottomY + grommetBotY) * 0.52, mbZ + zArc],
            [grommetX, grommetBotY, trayZ - 0.05],
          ],
          radius,
          16
        ),
      });
    };

    // HD Audio (bottom-left)
    addBottomLead(-0.4, -D / 2 + 0.94, 0.013, 0.12, '#111319');
    // 5V ARGB bottom header (subtle dark braided lead)
    addBottomLead(-0.31, -D / 2 + 1.02, 0.01, 0.11, '#191c24');
    // SYS_FAN2 bottom fan lead
    addBottomLead(-0.22, -D / 2 + 1.09, 0.009, 0.13, '#101216');
    // USB 2.0 #1 & #2 (bottom-center)
    addBottomLead(-0.08, -D / 2 + 1.16, 0.013, 0.12, '#12151c');
    addBottomLead(0.02, -D / 2 + 1.24, 0.013, 0.13, '#12151c');
    // Front Panel 4 individual fine leads (PWR_SW, RST_SW, PWR_LED, HDD_LED)
    addBottomLead(0.24, -D / 2 + 1.74, 0.009, 0.12, '#101216');
    addBottomLead(0.28, -D / 2 + 1.8, 0.0085, 0.11, '#161922', false);
    addBottomLead(0.32, -D / 2 + 1.86, 0.0085, 0.13, '#101216', false);
    addBottomLead(0.36, -D / 2 + 1.92, 0.0085, 0.105, '#1a1d26', false);

    // 7. Top-Edge Fine PWM & 5V ARGB Leads (CPU_FAN, AIO_PUMP, Top ARGB)
    // CPU_FAN lead from cooler block tucked up to top header
    dupontPlugs.push([mbX + 0.18, mbTopY - 0.04, mbZ + 0.056]);
    thinWires.push({
      color: '#11141a',
      geo: makeTube(
        [
          [cpuX + 0.16, cpuY + 0.22, mbZ + 0.1],
          [cpuX + 0.3, cpuY + 0.44, mbZ + 0.13],
          [mbX + 0.18, mbTopY - 0.04, mbZ + 0.056],
        ],
        0.0085,
        14
      ),
    });

    // AIO_PUMP / secondary cooler RGB micro-lead
    dupontPlugs.push([mbX + 0.32, mbTopY - 0.04, mbZ + 0.056]);
    thinWires.push({
      color: '#171a22',
      geo: makeTube(
        [
          [cpuX + 0.22, cpuY + 0.16, mbZ + 0.11],
          [cpuX + 0.4, cpuY + 0.38, mbZ + 0.14],
          [mbX + 0.32, mbTopY - 0.04, mbZ + 0.056],
        ],
        0.008,
        14
      ),
    });

    // Top-right 5V ARGB daisy-chain lead from top-right header into top-right tray grommet
    dupontPlugs.push([mbX + mbDims.w * 0.34, mbTopY - 0.05, mbZ + 0.056]);
    thinWires.push({
      color: '#13161e',
      geo: makeTube(
        [
          [mbX + mbDims.w * 0.34, mbTopY - 0.05, mbZ + 0.056],
          [(mbX + mbDims.w * 0.34 + grommetRightX) * 0.5, mbTopY + 0.04, mbZ + 0.13],
          [grommetRightX, H * 0.16 + 0.2, trayZ - 0.05],
        ],
        0.009,
        14
      ),
    });

    // 8. Rear Exhaust Fan PWM Lead tucked tightly along rear edge into motherboard SYS_FAN1
    thinWires.push({
      color: '#101216',
      geo: makeTube(
        [
          [-D / 2 + 0.18, rearFanY - 0.42, rearFanZ - 0.32],
          [-D / 2 + 0.28, mbY + mbDims.h * 0.1, mbZ + 0.09],
          [mbX - mbDims.w * 0.32, mbY + mbDims.h * 0.04, mbZ + 0.055],
        ],
        0.0085,
        14
      ),
    });

    // 9. Side Intake / Front Fan Daisy-Chain PWM + ARGB Leads into Tray Grommet
    if (isDualChamber) {
      thinWires.push({
        color: '#111319',
        geo: makeTube(
          [
            [sideFanX - sideFanSize * 0.42, 0.22, sideFanZ - 0.06],
            [grommetRightX + 0.18, 0.16, trayZ + 0.04],
            [grommetRightX, H * 0.16 - 0.1, trayZ - 0.06],
          ],
          0.0095,
          14
        ),
      });
      thinWires.push({
        color: '#181b24',
        geo: makeTube(
          [
            [sideFanX - sideFanSize * 0.42, -0.34, sideFanZ - 0.06],
            [grommetRightX + 0.18, -0.38, trayZ + 0.04],
            [grommetRightX, -H * 0.18 + 0.04, trayZ - 0.06],
          ],
          0.0095,
          14
        ),
      });
    } else {
      thinWires.push({
        color: '#111319',
        geo: makeTube(
          [
            [D / 2 - 0.32, 0.3, -W / 2 + 0.42],
            [grommetRightX + 0.22, 0.24, trayZ + 0.05],
            [grommetRightX, H * 0.16 - 0.08, trayZ - 0.06],
          ],
          0.0095,
          14
        ),
      });
    }

    // 10. Top AIO Radiator Fan PWM Lead tucked neatly into top-left grommet
    if (cooler?.type.startsWith('aio-')) {
      thinWires.push({
        color: '#12151c',
        geo: makeTube(
          [
            [-D / 2 + 0.65, H / 2 - 0.38, isDualChamber ? 0.12 : -0.1],
            [grommetTopX + 0.1, grommetTopY + 0.06, trayZ + 0.1],
            [grommetTopX + 0.14, grommetTopY, trayZ - 0.05],
          ],
          0.0095,
          14
        ),
      });
    }

    // 11. SATA Data Ribbon (with locking metallic clip) & Direct Drive SATA Lead when 2.5" SSD / 3.5" HDD is installed
    let sataMbGeo: THREE.TubeGeometry | null = null;
    let sataDriveGeo: THREE.TubeGeometry | null = null;
    let sataPlugPos: [number, number, number] | null = null;
    if (storage && storage.formFactor !== 'M.2') {
      sataPlugPos = [mbRightX, mbY - mbDims.h * 0.26, mbZ + 0.068];
      sataMbGeo = makeTube(
        [
          [mbRightX, mbY - mbDims.h * 0.26, mbZ + 0.065],
          [(mbRightX + grommetRightX) * 0.5, mbY - mbDims.h * 0.28, mbZ + 0.15],
          [grommetRightX, -H * 0.18 - 0.12, trayZ - 0.05],
        ],
        0.015,
        14
      );
      if (storage.formFactor === '2.5-inch') {
        sataDriveGeo = makeTube(
          [
            [storageX - 0.5, storageY, storageZ + 0.08],
            [storageX - 0.68, storageY + 0.04, (storageZ + trayZ) * 0.5 + 0.12],
            [isDualChamber ? grommetRightX : -D / 2 + 1.85, grommetBotY, trayZ - 0.05],
          ],
          0.014,
          14
        );
      }
    }

    return {
      atxStrands,
      atxPlugPos,
      atxComb1Pos,
      atxComb2Pos,
      epsStrands,
      epsPlugPos,
      gpuStrands,
      gpuPlugPos,
      gpuComb1Pos,
      gpuComb2Pos,
      usb3Geo,
      usb3PlugPos,
      usbcGeo,
      usbcPlugPos,
      dupontPlugs,
      thinWires,
      sataMbGeo,
      sataDriveGeo,
      sataPlugPos,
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
    cooler,
    storage,
    storageX,
    storageY,
    storageZ,
    isDualChamber,
    isCompactCase,
    grommetRightX,
    grommetTopX,
    grommetTopY,
    grommetBotY,
    sideFanX,
    sideFanZ,
    sideFanSize,
    rearFanY,
    rearFanZ,
    trayZ,
    H,
    D,
    W,
  ]);

  const internalLightColor = getRgbColorHex(rgbMode, '#a5b4fc');
  const cablePbr = useMemo(() => getBraidedCablePBR('#161920'), []);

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

      {/* Telescoping Anodized Aluminum Anti-Sag GPU Support Pillar (for heavy 2.6+ slot GPUs) */}
      {!exploded && antiSagPillar && (
        <group position={[antiSagPillar.x, antiSagPillar.y, antiSagPillar.z]}>
          {/* Magnetic rubber-cushioned base */}
          <mesh position={[0, -antiSagPillar.h / 2 + 0.03, 0]}>
            <cylinderGeometry args={[0.075, 0.085, 0.06, 20]} />
            <meshStandardMaterial color="#14171d" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Lower knurled anodized barrel */}
          <mesh position={[0, -antiSagPillar.h * 0.15, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, antiSagPillar.h * 0.65, 20]} />
            <meshStandardMaterial color="#1d212a" metalness={0.84} roughness={0.28} />
          </mesh>
          {/* Upper telescoping threaded silver rod */}
          <mesh position={[0, antiSagPillar.h * 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.034, 0.034, antiSagPillar.h * 0.52, 18]} />
            <meshStandardMaterial color="#adb5c4" metalness={0.95} roughness={0.2} />
          </mesh>
          {/* Locking aluminum thumb nut */}
          <mesh position={[0, antiSagPillar.h * 0.14, 0]}>
            <cylinderGeometry args={[0.056, 0.056, 0.04, 16]} />
            <meshStandardMaterial color="#8f97a6" metalness={0.92} roughness={0.24} />
          </mesh>
          {/* Top soft silicone GPU contact pad */}
          <mesh position={[0, antiSagPillar.h / 2 - 0.015, 0]}>
            <cylinderGeometry args={[0.062, 0.054, 0.03, 20]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.1} roughness={0.9} />
          </mesh>
        </group>
      )}

      {/* PSU */}
      {psu && (
        <AnimatedSlot key={`${psu.id}-${isDualChamber ? 'dc' : 'std'}`} target={psuTarget}>
          <group rotation={isDualChamber ? [-Math.PI / 2, 0, 0] : [0, 0, 0]}>
            <PsuModel psu={psu} fansSpinning={fansSpinning} />
          </group>
        </AnimatedSlot>
      )}

      {/* === Complete Realistic Internal PC Wiring Harness (Every Strand Enters a Grommet or Connector!) === */}
      {!exploded && motherboard && psu && (
        <group>
          {/* 1. Individually-Combed 24-Pin ATX Flat Ribbon Bundle (5 Braided Strands + Plug + 2 Combs) */}
          {wiring.atxStrands.map((geo, i) => (
            <mesh key={`atx-${i}`} geometry={geo} castShadow>
              <meshStandardMaterial
                map={cablePbr.map}
                normalMap={cablePbr.normalMap}
                normalScale={new THREE.Vector2(0.95, 0.95)}
                roughnessMap={cablePbr.roughnessMap}
                roughness={0.84}
                metalness={0.16}
              />
            </mesh>
          ))}
          <mesh position={wiring.atxPlugPos}>
            <boxGeometry args={[0.085, 0.3, 0.085]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.25} roughness={0.62} />
          </mesh>
          <mesh position={wiring.atxComb1Pos}>
            <boxGeometry args={[0.028, 0.25, 0.056]} />
            <meshStandardMaterial color="#181b22" metalness={0.42} roughness={0.48} />
          </mesh>
          <mesh position={wiring.atxComb2Pos}>
            <boxGeometry args={[0.028, 0.24, 0.056]} />
            <meshStandardMaterial color="#181b22" metalness={0.42} roughness={0.48} />
          </mesh>

          {/* 2. Dual 8-Pin EPS CPU Power Strands + Molded Plug */}
          {wiring.epsStrands.map((geo, i) => (
            <mesh key={`eps-${i}`} geometry={geo}>
              <meshStandardMaterial
                map={cablePbr.map}
                normalMap={cablePbr.normalMap}
                normalScale={new THREE.Vector2(0.9, 0.9)}
                roughnessMap={cablePbr.roughnessMap}
                roughness={0.84}
                metalness={0.16}
              />
            </mesh>
          ))}
          <mesh position={wiring.epsPlugPos}>
            <boxGeometry args={[0.16, 0.08, 0.085]} />
            <meshStandardMaterial color="#0b0c0f" metalness={0.25} roughness={0.62} />
          </mesh>

          {/* 3. Multi-Strand Braided GPU Power Harness + Molded Plug + 2 Cable Combs */}
          {wiring.gpuStrands.length > 0 && (
            <>
              {wiring.gpuStrands.map((geo, i) => (
                <mesh key={`gpu-c-${i}`} geometry={geo} castShadow>
                  <meshStandardMaterial
                    map={cablePbr.map}
                    normalMap={cablePbr.normalMap}
                    normalScale={new THREE.Vector2(0.95, 0.95)}
                    roughnessMap={cablePbr.roughnessMap}
                    roughness={0.84}
                    metalness={0.16}
                  />
                </mesh>
              ))}
              {wiring.gpuPlugPos && (
                <group position={wiring.gpuPlugPos}>
                  <mesh>
                    <boxGeometry args={[0.17, 0.1, 0.085]} />
                    <meshStandardMaterial color="#0b0c0f" metalness={0.28} roughness={0.58} />
                  </mesh>
                  {/* Top retention clip tab */}
                  <mesh position={[0, 0.056, -0.01]}>
                    <boxGeometry args={[0.04, 0.018, 0.055]} />
                    <meshStandardMaterial color="#272c36" metalness={0.45} roughness={0.45} />
                  </mesh>
                </group>
              )}
              {wiring.gpuComb1Pos && (
                <mesh position={wiring.gpuComb1Pos}>
                  <boxGeometry args={[0.145, 0.028, 0.055]} />
                  <meshStandardMaterial color="#181b22" metalness={0.42} roughness={0.48} />
                </mesh>
              )}
              {wiring.gpuComb2Pos && (
                <mesh position={wiring.gpuComb2Pos}>
                  <boxGeometry args={[0.135, 0.028, 0.055]} />
                  <meshStandardMaterial color="#181b22" metalness={0.42} roughness={0.48} />
                </mesh>
              )}
            </>
          )}

          {/* 4. Thick Sleeved USB 3.0 19-Pin Cable + Blue-Trimmed Molded Plug */}
          <mesh geometry={wiring.usb3Geo}>
            <meshStandardMaterial color="#13161c" roughness={0.7} metalness={0.2} />
          </mesh>
          <group position={wiring.usb3PlugPos}>
            <mesh>
              <boxGeometry args={[0.075, 0.16, 0.075]} />
              <meshStandardMaterial color="#0d0f14" roughness={0.62} />
            </mesh>
            <mesh position={[0, 0, -0.022]}>
              <boxGeometry args={[0.08, 0.15, 0.022]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.48} />
            </mesh>
          </group>

          {/* 5. Front-Panel USB-C Key-A Cable + Silver Metallic Plug */}
          <mesh geometry={wiring.usbcGeo}>
            <meshStandardMaterial color="#14171e" roughness={0.68} metalness={0.22} />
          </mesh>
          <mesh position={wiring.usbcPlugPos}>
            <boxGeometry args={[0.055, 0.085, 0.068]} />
            <meshStandardMaterial color="#a6aebc" metalness={0.92} roughness={0.24} />
          </mesh>

          {/* 6. Rich Micro-Wiring Bundle (HD Audio, USB 2.0, F_PANEL x4, ARGB, CPU_FAN, AIO_PUMP, Rear/Side Fans) */}
          {wiring.thinWires.map((w, idx) => (
            <mesh key={`tw-${idx}`} geometry={w.geo}>
              <meshStandardMaterial color={w.color} roughness={0.76} metalness={0.14} />
            </mesh>
          ))}

          {/* Molded DuPont Pin Header Connectors seated on motherboard headers */}
          {wiring.dupontPlugs.map((pos, idx) => (
            <mesh key={`dp-${idx}`} position={pos}>
              <boxGeometry args={[0.052, 0.044, 0.046]} />
              <meshStandardMaterial color="#0d0f14" metalness={0.2} roughness={0.68} />
            </mesh>
          ))}

          {/* 7. SATA Data Ribbon (with silver clip) when 2.5" SSD or 3.5" HDD is installed */}
          {wiring.sataMbGeo && (
            <mesh geometry={wiring.sataMbGeo}>
              <meshStandardMaterial color="#161922" roughness={0.62} metalness={0.24} />
            </mesh>
          )}
          {wiring.sataDriveGeo && (
            <mesh geometry={wiring.sataDriveGeo}>
              <meshStandardMaterial color="#161922" roughness={0.62} metalness={0.24} />
            </mesh>
          )}
          {wiring.sataPlugPos && (
            <group position={wiring.sataPlugPos}>
              <mesh>
                <boxGeometry args={[0.08, 0.055, 0.055]} />
                <meshStandardMaterial color="#0d0f14" roughness={0.6} />
              </mesh>
              <mesh position={[0.01, 0, 0.028]}>
                <boxGeometry args={[0.036, 0.026, 0.008]} />
                <meshStandardMaterial color="#cfd5e0" metalness={0.94} roughness={0.2} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  );
};
