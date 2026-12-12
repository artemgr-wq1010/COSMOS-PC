import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CoolerComponent, RgbMode } from '../../types/hardware';
import { TemperatureUnit } from '../../types/settings';
import {
  getAioLcdTexture,
  getBraidedCablePBR,
  getBrushedMetalPBR,
  getPowderCoatPBR,
} from '../textures';
import {
  createTowerHeatpipeGeometry,
  getRoundedBoxGeometry,
  getSweptFanBladeGeometry,
} from './geometryUtils';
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
}> = ({
  size,
  position,
  rotation = [0, 0, 0],
  spinning,
  frameColor,
  bladeColor,
  rgbMode,
  hasRgb,
}) => {
  const rotorRef = useRef<THREE.Group>(null);
  const rgbMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const radius = size * 0.44;
  const frameGeo = useMemo(() => getRoundedBoxGeometry(size, size, 0.22, 0.035, 3), [size]);
  const bladeGeo = useMemo(() => getSweptFanBladeGeometry(radius), [radius]);

  useFrame((state, delta) => {
    if (spinning && rotorRef.current) {
      rotorRef.current.rotation.z -= delta * 11;
    }
    if (hasRgb && rgbMatRef.current) {
      updateRgbMaterial(rgbMatRef.current, rgbMode, state.clock.elapsedTime, 0.4, 1.9);
    }
  });

  const blades = [0, 1, 2, 3, 4, 5, 6, 7, 8];

  return (
    <group position={position} rotation={rotation}>
      {/* Beveled outer fan housing */}
      <mesh geometry={frameGeo} castShadow>
        <meshStandardMaterial color={frameColor} metalness={0.28} roughness={0.5} />
      </mesh>
      {/* Inner fan shroud bore */}
      <mesh position={[0, 0, 0.002]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius, radius, 0.225, 32]} />
        <meshStandardMaterial color="#090a0d" metalness={0.2} roughness={0.82} />
      </mesh>
      {hasRgb && (
        <mesh position={[0, 0, 0.115]}>
          <torusGeometry args={[radius * 0.96, 0.018, 12, 40]} />
          <meshStandardMaterial
            ref={rgbMatRef}
            color="#ffffff"
            emissive="#ffffff"
            emissiveIntensity={rgbMode === 'off' ? 0 : 1.7}
            toneMapped={false}
          />
        </mesh>
      )}
      <group ref={rotorRef} position={[0, 0, 0.02]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[radius * 0.28, radius * 0.28, 0.16, 24]} />
          <meshStandardMaterial color={bladeColor} metalness={0.38} roughness={0.42} />
        </mesh>
        {blades.map((b) => {
          const ang = (b / blades.length) * Math.PI * 2;
          return (
            <group key={b} rotation={[0, 0, ang]}>
              <mesh geometry={bladeGeo} position={[radius * 0.22, 0, 0]}>
                <meshStandardMaterial color={bladeColor} metalness={0.28} roughness={0.44} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
};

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
        <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.36, 0.36, 44]} />
          <meshPhysicalMaterial
            map={powderPbr.map}
            normalMap={powderPbr.normalMap}
            normalScale={new THREE.Vector2(0.5, 0.5)}
            roughnessMap={powderPbr.roughnessMap}
            metalness={0.58}
            roughness={0.44}
            clearcoat={0.25}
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
            normalScale={new THREE.Vector2(0.45, 0.45)}
            roughnessMap={powderPbr.roughnessMap}
            metalness={0.62}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <boxGeometry args={[radLen - 0.16, 0.02, 1.12]} />
          <meshStandardMaterial color="#2c3038" metalness={0.8} roughness={0.4} />
        </mesh>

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
              bladeColor="#22262e"
              rgbMode={rgbMode}
              hasRgb={cooler.hasRgb}
            />
          );
        })}
      </group>
    </group>
  );
};
