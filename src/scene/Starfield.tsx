import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GraphicsQuality } from '../types/settings';

export const Starfield: React.FC<{ quality?: GraphicsQuality }> = ({ quality = 'ultra' }) => {
  const groupRef = useRef<THREE.Group>(null);

  const nearCount = quality === 'ultra' ? 1200 : quality === 'high' ? 800 : 400;
  const farCount = quality === 'ultra' ? 2400 : quality === 'high' ? 1500 : 800;

  const { nearGeo, farGeo } = useMemo(() => {
    const createLayer = (count: number, minR: number, maxR: number) => {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);

      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2 * Math.PI;
        const phi = Math.acos(2 * v - 1);
        const r = minR + Math.random() * (maxR - minR);

        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);

        const tint = Math.random();
        const brightness = 0.45 + Math.random() * 0.55;
        if (tint < 0.25) {
          colors[i * 3] = brightness * 0.85;
          colors[i * 3 + 1] = brightness * 0.91;
          colors[i * 3 + 2] = brightness;
        } else if (tint > 0.85) {
          colors[i * 3] = brightness;
          colors[i * 3 + 1] = brightness * 0.95;
          colors[i * 3 + 2] = brightness * 0.86;
        } else {
          colors[i * 3] = brightness;
          colors[i * 3 + 1] = brightness;
          colors[i * 3 + 2] = brightness;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return geo;
    };

    return {
      nearGeo: createLayer(nearCount, 24, 52),
      farGeo: createLayer(farCount, 52, 95),
    };
  }, [nearCount, farCount]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.008;
      groupRef.current.rotation.x += delta * 0.002;
    }
  });

  return (
    <group ref={groupRef}>
      <points geometry={nearGeo}>
        <pointsMaterial
          size={0.14}
          vertexColors
          transparent
          opacity={0.72}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
      <points geometry={farGeo}>
        <pointsMaterial
          size={0.09}
          vertexColors
          transparent
          opacity={0.45}
          sizeAttenuation
          depthWrite={false}
        />
      </points>
    </group>
  );
};
