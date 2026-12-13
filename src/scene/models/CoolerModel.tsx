import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CoolerComponent, RgbMode } from '../../types/hardware';
import { TemperatureUnit } from '../../types/settings';
import {
  getAioLcdTexture,
  getBraidedCablePBR,
  getBrushedMetalPBR,
  getHoneycombMeshPBR,
  getPowderCoatPBR,
} from '../textures';
import {
  createTowerHeatpipeGeometry,
  getRoundedBoxGeometry,
} from './geometryUtils';
import { RealisticFan } from './RealisticFan';
import { updateRgbMaterial } from './rgbUtils';

interface CoolerModelProps {
  cooler: CoolerComponent;
  fansSpinning: boolean;
  rgbMode: RgbMode;
  cpuName?: string;
  temperatureUnit?: TemperatureUnit;
  radiatorOffset?: [number, number, number];
  inspectMode?: boolean;
}

const TowerFan: React.FC<{
  size: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  spinning: boolean;
  frameColor: string;
  bladeColor: string;
  rgbMode: RgbMode;
  hasRgb: boolean;
  phase?: number;
}> = ({
  size,
  position,
  rotation = [0, 0, 0],
  spinning,
  frameColor,
  bladeColor,
  rgbMode,
  hasRgb,
  phase = 0.35,
}) => (
  <RealisticFan
    size={size}
    depth={0.22}
    position={position}
    rotation={rotation}
    spinning={spinning}
    frameColor={frameColor}
    bladeColor={bladeColor}
    rgbMode={rgbMode}
    hasRgb={hasRgb}
    phase={phase}
    speed={11}
  />
);

/** Single-draw-call dense instanced fin stack for air towers */
const InstancedFinTower: React.FC<{
  offsetX: number;
  height: number;
  towerWidth: number;
  towerTall: number;
  finColor: string;
  brushedPbr: ReturnType<typeof getBrushedMetalPBR>;
  isBlack: boolean;
}> = ({ offsetX, height, towerWidth, towerTall, finColor, brushedPbr, isBlack }) => {
  const finLayers = 32;
  const finInstRef = useRef<THREE.InstancedMesh>(null);
  const topCapGeo = useMemo(
    () => getRoundedBoxGeometry(towerWidth + 0.02, towerTall + 0.02, 0.04, 0.014, 2),
    [towerWidth, towerTall]
  );

  useEffect(() => {
    const inst = finInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finLayers; i++) {
      const z = -height * 0.36 + (i / (finLayers - 1)) * (height * 0.72);
      dummy.position.set(0, 0, z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [height]);

  return (
    <group position={[offsetX, 0, height * 0.54]}>
      <instancedMesh ref={finInstRef} args={[undefined, undefined, finLayers]} castShadow>
        <boxGeometry args={[towerWidth, towerTall, 0.012]} />
        <meshStandardMaterial color={finColor} metalness={0.88} roughness={0.26} />
      </instancedMesh>
      <mesh geometry={topCapGeo} position={[0, 0, height * 0.39]} castShadow>
        <meshPhysicalMaterial
          color={isBlack ? '#16181c' : '#9ca3af'}
          map={brushedPbr.map}
          normalMap={brushedPbr.normalMap}
          normalScale={new THREE.Vector2(0.6, 0.6)}
          roughnessMap={brushedPbr.roughnessMap}
          metalness={0.88}
          roughness={0.38}
          clearcoat={0.2}
        />
      </mesh>
      {[-0.36, -0.18, 0, 0.18, 0.36].map((hy, idx) => (
        <mesh key={idx} position={[0, hy, height * 0.42]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.042, 14]} />
          <meshStandardMaterial
            color={isBlack ? '#2c3038' : '#d27848'}
            metalness={0.94}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
};

export const CoolerModel: React.FC<CoolerModelProps> = ({
  cooler,
  fansSpinning,
  rgbMode,
  cpuName = 'CPU',
  temperatureUnit = 'C',
  radiatorOffset = [0.35, 1.38, 0.45],
  inspectMode = false,
}) => {
  const isAio = cooler.type.startsWith('aio-');
  const isDual = cooler.type === 'air-dual';
  const brushedPbr = useMemo(() => getBrushedMetalPBR('#9aa1ad', false), []);
  const powderPbr = useMemo(() => getPowderCoatPBR('#15171c'), []);
  const braidPbr = useMemo(() => getBraidedCablePBR('#16181e'), []);
  const radFinPbr = useMemo(() => getHoneycombMeshPBR(true), []);
  const lcdTex = useMemo(
    () => getAioLcdTexture(cpuName, 44, temperatureUnit, !isAio),
    [cpuName, temperatureUnit, isAio]
  );
  const pumpRgbRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame((state) => {
    if (cooler.hasRgb && pumpRgbRef.current) {
      updateRgbMaterial(pumpRgbRef.current, rgbMode, state.clock.elapsedTime, 0.25, 2.2);
    }
  });

  const radLen = (cooler.radiatorMm ?? 360) / 100;
  const radFanCount = cooler.radiatorMm === 240 ? 2 : 3;
  const radFanSize = cooler.radiatorMm === 420 ? 1.32 : 1.14;
  const radPos: [number, number, number] = inspectMode ? [0, 0.85, 0] : radiatorOffset;
  const pumpPos: [number, number, number] = inspectMode ? [0, -0.55, 0] : [0, 0, 0];

  // Unconditional hooks for AIO hoses & Air bent heatpipes
  const { tubeGeo1, tubeGeo2 } = useMemo(() => {
    if (!isAio) return { tubeGeo1: null, tubeGeo2: null };
    const endX = radPos[0] + radLen * 0.42;
    const endY = radPos[1] - 0.14;
    const endZ = radPos[2] - 0.08;

    const p1 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pumpPos[0] + 0.24, pumpPos[1] - 0.06, pumpPos[2] + 0.26),
      new THREE.Vector3(pumpPos[0] + 0.72, pumpPos[1] - 0.12, pumpPos[2] + 0.62),
      new THREE.Vector3(endX * 0.78 + 0.22, (pumpPos[1] + endY) * 0.55, endZ + 0.48),
      new THREE.Vector3(endX, endY, endZ),
    ]);
    const p2 = new THREE.CatmullRomCurve3([
      new THREE.Vector3(pumpPos[0] + 0.24, pumpPos[1] + 0.08, pumpPos[2] + 0.26),
      new THREE.Vector3(pumpPos[0] + 0.82, pumpPos[1] + 0.04, pumpPos[2] + 0.68),
      new THREE.Vector3(endX * 0.82 + 0.28, (pumpPos[1] + endY) * 0.62, endZ + 0.56),
      new THREE.Vector3(endX - 0.12, endY, endZ + 0.12),
    ]);

    return {
      tubeGeo1: new THREE.TubeGeometry(p1, 32, 0.046, 12, false),
      tubeGeo2: new THREE.TubeGeometry(p2, 32, 0.046, 12, false),
    };
  }, [isAio, radPos[0], radPos[1], radPos[2], radLen, pumpPos[0], pumpPos[1], pumpPos[2]]);

  const airHeight = Math.min(1.65, cooler.heightMm / 100);
  const heatpipeGeos = useMemo(() => {
    if (isAio) return [];
    const ys = [-0.3, -0.1, 0.1, 0.3];
    if (isDual) {
      return [
        ...ys.map((y) => createTowerHeatpipeGeometry(-0.42, y, airHeight)),
        ...ys.map((y) => createTowerHeatpipeGeometry(0.42, y, airHeight)),
      ];
    }
    return ys.map((y) => createTowerHeatpipeGeometry(0, y, airHeight));
  }, [isAio, isDual, airHeight]);

  const radHousingGeo = useMemo(
    () => getRoundedBoxGeometry(radLen, 0.27, 1.24, 0.025, 2),
    [radLen]
  );

  const finColor =
    cooler.colorScheme === 'black'
      ? '#1f2228'
      : cooler.colorScheme === 'white'
        ? '#e5e7eb'
        : '#c3c9d4';
  const fanFrameColor =
    cooler.colorScheme === 'noctua'
      ? '#c8b398'
      : cooler.colorScheme === 'white'
        ? '#d4d8e0'
        : '#181a1f';
  const fanBladeColor =
    cooler.colorScheme === 'noctua'
      ? '#6b3e26'
      : cooler.colorScheme === 'white'
        ? '#c7cdd6'
        : '#22252b';

  // ==================== AIR TOWER COOLER ====================
  if (!isAio) {
    const towerWidth = isDual ? 0.5 : 0.46;
    const towerTall = isDual ? 1.24 : 1.12;

    return (
      <group
        position={[0, 0, inspectMode ? -airHeight * 0.45 : 0]}
        scale={inspectMode ? 1.35 : 1.0}
      >
        {/* Sintered Copper Coldplate + Mounting Bracket */}
        <mesh position={[0, 0, 0.04]} castShadow>
          <boxGeometry args={[0.42, 0.42, 0.08]} />
          <meshStandardMaterial color="#d27848" metalness={0.96} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <boxGeometry args={[0.72, 0.12, 0.03]} />
          <meshStandardMaterial color="#a6adb8" metalness={0.92} roughness={0.24} />
        </mesh>

        {/* Real Curved U-Bent Sintered Copper Heatpipes */}
        {heatpipeGeos.map((geo, idx) => (
          <mesh key={idx} geometry={geo} castShadow>
            <meshStandardMaterial color="#d27848" metalness={0.95} roughness={0.2} />
          </mesh>
        ))}

        {/* Single or Dual Dense Instanced Fin Stacks (clean clearance around central fan + RGB ring!) */}
        {isDual ? (
          <>
            <InstancedFinTower
              offsetX={-0.42}
              height={airHeight}
              towerWidth={towerWidth}
              towerTall={towerTall}
              finColor={finColor}
              brushedPbr={brushedPbr}
              isBlack={cooler.colorScheme === 'black'}
            />
            <InstancedFinTower
              offsetX={0.42}
              height={airHeight}
              towerWidth={towerWidth}
              towerTall={towerTall}
              finColor={finColor}
              brushedPbr={brushedPbr}
              isBlack={cooler.colorScheme === 'black'}
            />
            <TowerFan
              size={1.14}
              position={[0, 0, airHeight * 0.56]}
              rotation={[0, Math.PI / 2, 0]}
              spinning={fansSpinning}
              frameColor={fanFrameColor}
              bladeColor={fanBladeColor}
              rgbMode={rgbMode}
              hasRgb={cooler.hasRgb}
            />
            <TowerFan
              size={1.0}
              position={[0.8, 0, airHeight * 0.68]}
              rotation={[0, Math.PI / 2, 0]}
              spinning={fansSpinning}
              frameColor={fanFrameColor}
              bladeColor={fanBladeColor}
              rgbMode={rgbMode}
              hasRgb={cooler.hasRgb}
            />
          </>
        ) : (
          <>
            <InstancedFinTower
              offsetX={0}
              height={airHeight}
              towerWidth={towerWidth}
              towerTall={towerTall}
              finColor={finColor}
              brushedPbr={brushedPbr}
              isBlack={cooler.colorScheme === 'black'}
            />
            <TowerFan
              size={1.1}
              position={[0.35, 0, airHeight * 0.56]}
              rotation={[0, Math.PI / 2, 0]}
              spinning={fansSpinning}
              frameColor={fanFrameColor}
              bladeColor={fanBladeColor}
              rgbMode={rgbMode}
              hasRgb={cooler.hasRgb}
            />
          </>
        )}

        {/* Digital Top Bezel Housing + Crisp Temperature Screen (covers heatpipe tips cleanly, e.g. AK620 Digital) */}
        {cooler.hasLcdScreen && (
          <group position={[0, 0, airHeight * 0.985]}>
            <mesh castShadow>
              <boxGeometry args={[isDual ? 1.34 : 0.56, towerTall + 0.04, 0.055]} />
              <meshPhysicalMaterial
                map={powderPbr.map}
                normalMap={powderPbr.normalMap}
                normalScale={new THREE.Vector2(0.45, 0.45)}
                roughnessMap={powderPbr.roughnessMap}
                metalness={0.55}
                roughness={0.35}
                clearcoat={0.6}
              />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <circleGeometry args={[0.38, 40]} />
              <meshPhysicalMaterial
                map={lcdTex}
                emissiveMap={lcdTex}
                emissive="#ffffff"
                emissiveIntensity={0.82}
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.04}
              />
            </mesh>
          </group>
        )}
      </group>
    );
  }

  // ==================== AIO LIQUID COOLER ====================
  return (
    <group scale={inspectMode ? 0.92 : 1.0}>
      {/* === 1. CPU Waterblock / Pump Head === */}
      <group position={pumpPos}>
        <mesh position={[0, 0, 0.04]} castShadow>
          <boxGeometry args={[0.52, 0.52, 0.07]} />
          <meshStandardMaterial color="#d27848" metalness={0.95} roughness={0.18} />
        </mesh>
        {/* 4 Corner Spring-Loaded Stainless Thumbscrews on CPU Retention Bracket */}
        {[
          [-0.29, -0.29],
          [0.29, -0.29],
          [-0.29, 0.29],
          [0.29, 0.29],
        ].map(([sx, sy], i) => (
          <group key={i} position={[sx, sy, 0.08]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.034, 0.034, 0.09, 14]} />
              <meshStandardMaterial color="#b9c2cf" metalness={0.95} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.044, 0.044, 0.022, 16]} />
              <meshStandardMaterial color="#cfd7e4" metalness={0.96} roughness={0.16} />
            </mesh>
          </group>
        ))}
        {/* Dual Knurled Nickel-Plated 90-Degree Hose Swivel Fittings */}
        {[-0.06, 0.08].map((fy, i) => (
          <mesh key={`fit-${i}`} position={[0.29, fy, 0.26]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 0.12, 18]} />
            <meshStandardMaterial color="#9ea7b6" metalness={0.94} roughness={0.22} />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.36, 0.36, 44]} />
          <meshPhysicalMaterial
            map={powderPbr.map}
            normalMap={powderPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={powderPbr.roughnessMap}
            metalness={0.24}
            roughness={0.42}
            clearcoat={0.14}
          />
        </mesh>
        {cooler.hasRgb && (
          <mesh position={[0, 0, 0.42]}>
            <torusGeometry args={[0.31, 0.02, 16, 48]} />
            <meshStandardMaterial
              ref={pumpRgbRef}
              color="#ffffff"
              emissive="#ffffff"
              emissiveIntensity={rgbMode === 'off' ? 0 : 2.1}
              toneMapped={false}
            />
          </mesh>
        )}
        {cooler.hasLcdScreen ? (
          <mesh position={[0, 0, 0.425]}>
            <circleGeometry args={[0.27, 48]} />
            <meshPhysicalMaterial
              map={lcdTex}
              emissiveMap={lcdTex}
              emissive="#ffffff"
              emissiveIntensity={0.9}
              roughness={0.08}
              metalness={0.1}
              clearcoat={1}
              clearcoatRoughness={0.04}
            />
          </mesh>
        ) : (
          <mesh position={[0, 0, 0.425]}>
            <circleGeometry args={[0.27, 48]} />
            <meshPhysicalMaterial
              color="#22262e"
              map={brushedPbr.map}
              normalMap={brushedPbr.normalMap}
              normalScale={new THREE.Vector2(0.55, 0.55)}
              roughnessMap={brushedPbr.roughnessMap}
              metalness={0.9}
              roughness={0.32}
              clearcoat={0.35}
            />
          </mesh>
        )}
      </group>

      {/* === 2. Woven Nylon Braided Liquid Hoses (Sobel NormalMap) === */}
      {tubeGeo1 && (
        <mesh geometry={tubeGeo1} castShadow>
          <meshStandardMaterial
            map={braidPbr.map}
            normalMap={braidPbr.normalMap}
            normalScale={new THREE.Vector2(0.9, 0.9)}
            roughnessMap={braidPbr.roughnessMap}
            metalness={0.14}
            roughness={0.86}
          />
        </mesh>
      )}
      {tubeGeo2 && (
        <mesh geometry={tubeGeo2} castShadow>
          <meshStandardMaterial
            map={braidPbr.map}
            normalMap={braidPbr.normalMap}
            normalScale={new THREE.Vector2(0.9, 0.9)}
            roughnessMap={braidPbr.roughnessMap}
            metalness={0.14}
            roughness={0.86}
          />
        </mesh>
      )}

      {/* === 3. Beveled Top Radiator + Fin Core + Curved-Blade Spinning Fans === */}
      <group position={radPos}>
        <mesh geometry={radHousingGeo} castShadow receiveShadow>
          <meshStandardMaterial
            map={powderPbr.map}
            normalMap={powderPbr.normalMap}
            normalScale={new THREE.Vector2(0.16, 0.16)}
            roughnessMap={powderPbr.roughnessMap}
            metalness={0.22}
            roughness={0.46}
          />
        </mesh>
        <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[radLen - 0.16, 1.12]} />
          <meshStandardMaterial
            map={radFinPbr.map}
            normalMap={radFinPbr.normalMap}
            normalScale={new THREE.Vector2(0.85, 0.85)}
            roughnessMap={radFinPbr.roughnessMap}
            metalness={0.78}
            roughness={0.44}
          />
        </mesh>
        {/* Radiator Hose Compression Collars */}
        {[
          [radLen * 0.42, -0.14, -0.08],
          [radLen * 0.42 - 0.12, -0.14, 0.04],
        ].map(([fx, fy, fz], i) => (
          <mesh key={`rfit-${i}`} position={[fx, fy, fz]}>
            <cylinderGeometry args={[0.058, 0.058, 0.09, 18]} />
            <meshStandardMaterial color="#9ea7b6" metalness={0.94} roughness={0.22} />
          </mesh>
        ))}

        {Array.from({ length: radFanCount }, (_, i) => {
          const fx = (i - (radFanCount - 1) / 2) * (radFanSize + 0.02);
          return (
            <TowerFan
              key={i}
              size={radFanSize}
              position={[fx, -0.25, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              spinning={fansSpinning}
              frameColor="#16181d"
              bladeColor="#2a2f3a"
              rgbMode={rgbMode}
              hasRgb={cooler.hasRgb}
              phase={0.15 + i * 0.16}
            />
          );
        })}
      </group>
    </group>
  );
};
