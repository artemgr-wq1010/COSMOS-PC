import React, { useMemo } from 'react';
import * as THREE from 'three';
import { StorageComponent } from '../../types/hardware';
import {
  getBrushedMetalPBR,
  getHddLabelTexture,
  getPowderCoatPBR,
  getSata25LabelTexture,
  getSsdLabelTexture,
} from '../textures';
import { getRoundedBoxGeometry } from './geometryUtils';

interface StorageModelProps {
  storage: StorageComponent;
  inspectMode?: boolean;
}

export const StorageModel: React.FC<StorageModelProps> = ({ storage, inspectMode = false }) => {
  const labelTex = useMemo(
    () =>
      getSsdLabelTexture(
        storage.brand,
        storage.name,
        storage.interfaceType,
        storage.accentColor
      ),
    [storage.brand, storage.name, storage.interfaceType, storage.accentColor]
  );
  const sata25LabelTex = useMemo(
    () =>
      storage.formFactor === '2.5-inch'
        ? getSata25LabelTexture(
            storage.brand,
            storage.name,
            storage.interfaceType,
            storage.accentColor
          )
        : null,
    [
      storage.formFactor,
      storage.brand,
      storage.name,
      storage.interfaceType,
      storage.accentColor,
    ]
  );
  const hddLabelTex = useMemo(
    () =>
      storage.formFactor === '3.5-inch'
        ? getHddLabelTexture(
            storage.brand,
            storage.name,
            storage.capacityGb,
            storage.rpm ?? 7200,
            storage.cacheMb ?? 256,
            storage.accentColor
          )
        : null,
    [
      storage.formFactor,
      storage.brand,
      storage.name,
      storage.capacityGb,
      storage.rpm,
      storage.cacheMb,
      storage.accentColor,
    ]
  );
  const metalPbr = useMemo(() => getBrushedMetalPBR('#282b33', true), []);
  const steelCoverPbr = useMemo(() => getBrushedMetalPBR('#b8bec8', false), []);
  const dieCastPbr = useMemo(() => getPowderCoatPBR('#14161b'), []);

  const hddBodyGeo = useMemo(() => getRoundedBoxGeometry(1.47, 0.23, 1.02, 0.025, 3), []);
  const hddLidGeo = useMemo(() => getRoundedBoxGeometry(1.41, 0.036, 0.96, 0.012, 2), []);
  const ssd25Geo = useMemo(() => getRoundedBoxGeometry(1.0, 0.7, 0.075, 0.016, 3), []);
  const m2HeatsinkGeo = useMemo(() => getRoundedBoxGeometry(0.72, 0.22, 0.075, 0.012, 2), []);

  // ==================== 3.5-INCH SATA HDD ====================
  if (storage.formFactor === '3.5-inch') {
    const len = 1.47;
    const h = 0.26;
    const w = 1.02;

    return (
      <group scale={inspectMode ? 1.85 : 1.0}>
        {/* Sculpted Die-Cast Matte Black Aluminum Chassis */}
        <mesh geometry={hddBodyGeo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={dieCastPbr.map}
            normalMap={dieCastPbr.normalMap}
            normalScale={new THREE.Vector2(0.18, 0.18)}
            roughnessMap={dieCastPbr.roughnessMap}
            metalness={0.24}
            roughness={0.48}
            clearcoat={0.08}
          />
        </mesh>

        {/* Beveled Brushed Stainless-Steel Top Cover Lid */}
        <mesh geometry={hddLidGeo} position={[0, h * 0.45, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={steelCoverPbr.map}
            normalMap={steelCoverPbr.normalMap}
            normalScale={new THREE.Vector2(0.6, 0.6)}
            roughnessMap={steelCoverPbr.roughnessMap}
            metalness={0.92}
            roughness={0.26}
            clearcoat={0.28}
          />
        </mesh>

        {/* Exposed Machined Platter Spindle Hub (clear of label) */}
        <mesh position={[0.42, h * 0.515, 0]}>
          <cylinderGeometry args={[0.145, 0.165, 0.022, 32]} />
          <meshStandardMaterial color="#d4dae4" metalness={0.96} roughness={0.18} />
        </mesh>
        <mesh position={[0.42, h * 0.53, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.012, 20]} />
          <meshStandardMaterial color="#181a20" metalness={0.5} roughness={0.4} />
        </mesh>

        {/* 1.5K Spec Label */}
        {hddLabelTex && (
          <mesh position={[-0.2, h * 0.536, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[len * 0.56, w * 0.78]} />
            <meshPhysicalMaterial
              map={hddLabelTex}
              roughness={0.32}
              metalness={0.05}
              clearcoat={0.25}
            />
          </mesh>
        )}

        {/* 6 Perimeter Torx T8 Top Cover Screws */}
        {[
          [-len * 0.43, -w * 0.41],
          [-len * 0.43, w * 0.41],
          [0, -w * 0.42],
          [0, w * 0.42],
          [len * 0.43, -w * 0.41],
          [len * 0.43, w * 0.41],
        ].map(([sx, sz], i) => (
          <mesh key={i} position={[sx, h * 0.532, sz]}>
            <cylinderGeometry args={[0.022, 0.022, 0.014, 16]} />
            <meshStandardMaterial color="#d8dee8" metalness={0.96} roughness={0.16} />
          </mesh>
        ))}

        {/* Side Threaded Mounting Holes */}
        {[-0.44, 0, 0.44].map((mx, i) => (
          <React.Fragment key={i}>
            <mesh position={[mx, -0.01, w / 2 + 0.004]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.01, 14]} />
              <meshStandardMaterial color="#969da8" metalness={0.92} roughness={0.26} />
            </mesh>
            <mesh position={[mx, -0.01, -w / 2 - 0.004]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.01, 14]} />
              <meshStandardMaterial color="#969da8" metalness={0.92} roughness={0.26} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Underside Green/Teal Controller PCB with IC Chips */}
        <group position={[-0.22, -h * 0.46, 0]}>
          <mesh>
            <boxGeometry args={[len * 0.58, 0.018, w * 0.86]} />
            <meshPhysicalMaterial
              color="#0e4537"
              metalness={0.28}
              roughness={0.46}
              clearcoat={0.4}
            />
          </mesh>
          <mesh position={[0.04, -0.014, -0.08]}>
            <boxGeometry args={[0.18, 0.016, 0.18]} />
            <meshStandardMaterial color="#181b20" metalness={0.35} roughness={0.46} />
          </mesh>
          <mesh position={[-0.18, -0.014, 0.14]}>
            <boxGeometry args={[0.14, 0.015, 0.1]} />
            <meshStandardMaterial color="#181b20" metalness={0.35} roughness={0.46} />
          </mesh>
          <mesh position={[0.24, -0.014, 0.16]}>
            <boxGeometry args={[0.12, 0.015, 0.12]} />
            <meshStandardMaterial color="#20242c" metalness={0.5} roughness={0.38} />
          </mesh>
        </group>

        {/* Rear SATA Power & Data Connectors */}
        <group position={[-len / 2 - 0.008, -h * 0.24, 0.08]}>
          <mesh position={[0, 0, -0.14]}>
            <boxGeometry args={[0.036, 0.052, 0.24]} />
            <meshStandardMaterial color="#0b0c0f" roughness={0.62} />
          </mesh>
          <mesh position={[-0.018, 0, -0.14]}>
            <boxGeometry args={[0.008, 0.02, 0.2]} />
            <meshStandardMaterial color="#e0b54a" metalness={0.96} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[0.036, 0.052, 0.14]} />
            <meshStandardMaterial color="#0b0c0f" roughness={0.62} />
          </mesh>
          <mesh position={[-0.018, 0, 0.1]}>
            <boxGeometry args={[0.008, 0.02, 0.11]} />
            <meshStandardMaterial color="#e0b54a" metalness={0.96} roughness={0.18} />
          </mesh>
        </group>
      </group>
    );
  }

  // ==================== 2.5-INCH SATA SSD ====================
  if (storage.formFactor === '2.5-inch') {
    return (
      <group scale={inspectMode ? 2.2 : 1.0}>
        {!inspectMode && (
          <mesh position={[0, 0, -0.048]} receiveShadow>
            <boxGeometry args={[1.08, 0.78, 0.018]} />
            <meshStandardMaterial color="#121418" metalness={0.62} roughness={0.44} />
          </mesh>
        )}
        <mesh geometry={ssd25Geo} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={metalPbr.map}
            normalMap={metalPbr.normalMap}
            normalScale={new THREE.Vector2(0.55, 0.55)}
            roughnessMap={metalPbr.roughnessMap}
            metalness={0.82}
            roughness={0.42}
            clearcoat={0.22}
          />
        </mesh>
        {sata25LabelTex && (
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.88, 0.56]} />
            <meshPhysicalMaterial
              map={sata25LabelTex}
              roughness={0.32}
              metalness={0.18}
              clearcoat={0.3}
            />
          </mesh>
        )}
        <mesh position={[-0.49, -0.1, 0]}>
          <boxGeometry args={[0.04, 0.34, 0.045]} />
          <meshStandardMaterial color="#0b0c0e" roughness={0.65} />
        </mesh>
        <mesh position={[-0.512, -0.1, 0]}>
          <boxGeometry args={[0.008, 0.28, 0.016]} />
          <meshStandardMaterial color="#e0b54a" metalness={0.96} roughness={0.18} />
        </mesh>
      </group>
    );
  }

  // ==================== M.2 2280 NVMe SSD ====================
  return (
    <group scale={inspectMode ? 2.8 : 1.0}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.22, 0.016]} />
        <meshPhysicalMaterial
          color="#101318"
          metalness={0.25}
          roughness={0.5}
          clearcoat={0.35}
        />
      </mesh>
      <mesh position={[-0.415, 0, 0]}>
        <boxGeometry args={[0.045, 0.2, 0.018]} />
        <meshStandardMaterial color="#e2b84c" metalness={0.96} roughness={0.18} />
      </mesh>
      <mesh position={[0.38, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.018, 16]} />
        <meshStandardMaterial color="#d4dae4" metalness={0.96} roughness={0.18} />
      </mesh>

      {storage.hasHeatsink ? (
        <group position={[0.02, 0, 0.045]}>
          <mesh geometry={m2HeatsinkGeo} castShadow>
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
          {[-0.07, -0.02, 0.03, 0.08].map((ry, i) => (
            <mesh key={i} position={[0, ry, 0.042]}>
              <boxGeometry args={[0.68, 0.022, 0.022]} />
              <meshStandardMaterial color="#3c424e" metalness={0.92} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          <mesh position={[-0.22, 0, 0.016]}>
            <boxGeometry args={[0.14, 0.14, 0.018]} />
            <meshStandardMaterial color="#c2c8d2" metalness={0.94} roughness={0.2} />
          </mesh>
          <mesh position={[0.04, 0, 0.016]}>
            <boxGeometry args={[0.2, 0.16, 0.018]} />
            <meshStandardMaterial color="#1a1c21" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0.26, 0, 0.016]}>
            <boxGeometry args={[0.16, 0.16, 0.018]} />
            <meshStandardMaterial color="#1a1c21" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[0.03, 0, 0.028]}>
            <planeGeometry args={[0.64, 0.2]} />
            <meshStandardMaterial map={labelTex} roughness={0.34} metalness={0.22} />
          </mesh>
        </group>
      )}
    </group>
  );
};
