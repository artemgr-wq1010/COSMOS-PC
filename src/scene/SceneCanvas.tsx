import React, { Component, ReactNode, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { PcBuild, SceneControlsState } from '../types/hardware';
import { AppSettings } from '../types/settings';
import { PCAssembly } from './PCAssembly';
import { Starfield } from './Starfield';

interface SceneCanvasProps {
  build: PcBuild;
  controls: SceneControlsState;
  settings: AppSettings;
  estimatedWattageW: number;
}

/** Measures real-time render FPS smoothly with minimal overhead */
const FpsSampler: React.FC<{ onSample: (fps: number) => void }> = ({ onSample }) => {
  const frames = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    if (now - lastTime.current >= 450) {
      const fps = Math.round((frames.current * 1000) / (now - lastTime.current));
      onSample(fps);
      frames.current = 0;
      lastTime.current = now;
    }
  });
  return null;
};

/** Handles smooth camera framing transitions when switching Assembly vs Inspect or resetting camera */
const CameraRig: React.FC<{
  controls: SceneControlsState;
  orbitRef: React.RefObject<OrbitControlsImpl | null>;
}> = ({ controls, orbitRef }) => {
  const { camera } = useThree();
  const animating = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(3.6, 1.35, 6.2));
  const desiredTarget = useRef(new THREE.Vector3(0, 0, 0));

  useEffect(() => {
    if (controls.viewMode === 'inspect') {
      switch (controls.inspectTarget) {
        case 'cpu':
          desiredPos.current.set(1.1, 0.9, 2.35);
          break;
        case 'storage':
          desiredPos.current.set(1.9, 1.45, 3.35);
          break;
        case 'ram':
          desiredPos.current.set(2.2, 0.9, 3.2);
          break;
        case 'gpu':
          desiredPos.current.set(2.35, 1.05, 5.15);
          break;
        case 'cooler':
          desiredPos.current.set(2.6, 1.1, 4.1);
          break;
        case 'motherboard':
          desiredPos.current.set(1.3, 0.5, 4.4);
          break;
        case 'psu':
          desiredPos.current.set(2.4, 1.4, 3.3);
          break;
        case 'case':
          desiredPos.current.set(3.8, 1.4, 6.2);
          break;
      }
      desiredTarget.current.set(0, 0, 0);
    } else if (controls.exploded) {
      desiredPos.current.set(4.8, 1.7, 7.6);
      desiredTarget.current.set(0, 0.05, 0.45);
    } else {
      desiredPos.current.set(3.55, 1.25, 6.1);
      desiredTarget.current.set(0, 0.05, 0);
    }
    animating.current = true;
  }, [controls.viewMode, controls.inspectTarget, controls.exploded, controls.cameraResetNonce]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const t = Math.min(1, delta * 5.2);
    camera.position.lerp(desiredPos.current, t);
    if (orbitRef.current) {
      orbitRef.current.target.lerp(desiredTarget.current, t);
      orbitRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.04) {
      animating.current = false;
    }
  });

  useEffect(() => {
    const ctrl = orbitRef.current;
    if (!ctrl) return;
    const onStart = () => {
      animating.current = false;
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, [orbitRef]);

  return null;
};

/** Clean Post-Processing Pipeline (N8AO contact ambient occlusion + selective Bloom + Vignette) */
const PostProcessingPipeline: React.FC<{ settings: AppSettings }> = ({ settings }) => {
  const { graphicsQuality, ambientOcclusion, bloomEnabled } = settings;
  const useAo = ambientOcclusion && graphicsQuality !== 'standard';
  const useVignette = graphicsQuality === 'ultra';
  const msaa = graphicsQuality === 'ultra' ? 4 : graphicsQuality === 'high' ? 4 : 0;

  if (!useAo && !bloomEnabled && !useVignette) {
    return null;
  }

  // Explicit clean composer branches ensure EffectComposer never receives falsy children
  if (useAo && bloomEnabled && useVignette) {
    return (
      <EffectComposer multisampling={msaa}>
        <N8AO
          aoRadius={0.36}
          distanceFalloff={0.65}
          intensity={1.75}
          quality="medium"
          halfRes={false}
        />
        <Bloom luminanceThreshold={1.15} mipmapBlur intensity={0.42} radius={0.58} />
        <Vignette eskil={false} offset={0.28} darkness={0.36} />
      </EffectComposer>
    );
  }

  if (useAo && bloomEnabled) {
    return (
      <EffectComposer multisampling={msaa}>
        <N8AO
          aoRadius={0.34}
          distanceFalloff={0.65}
          intensity={1.55}
          quality="performance"
          halfRes
        />
        <Bloom luminanceThreshold={1.15} mipmapBlur intensity={0.42} radius={0.58} />
      </EffectComposer>
    );
  }

  if (useAo && useVignette) {
    return (
      <EffectComposer multisampling={msaa}>
        <N8AO
          aoRadius={0.36}
          distanceFalloff={0.65}
          intensity={1.75}
          quality="medium"
          halfRes={false}
        />
        <Vignette eskil={false} offset={0.28} darkness={0.36} />
      </EffectComposer>
    );
  }

  if (useAo) {
    return (
      <EffectComposer multisampling={msaa}>
        <N8AO
          aoRadius={0.34}
          distanceFalloff={0.65}
          intensity={1.55}
          quality="performance"
          halfRes
        />
      </EffectComposer>
    );
  }

  if (bloomEnabled && useVignette) {
    return (
      <EffectComposer multisampling={msaa}>
        <Bloom luminanceThreshold={1.15} mipmapBlur intensity={0.42} radius={0.58} />
        <Vignette eskil={false} offset={0.28} darkness={0.36} />
      </EffectComposer>
    );
  }

  if (bloomEnabled) {
    return (
      <EffectComposer multisampling={msaa}>
        <Bloom luminanceThreshold={1.15} mipmapBlur intensity={0.42} radius={0.58} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={msaa}>
      <Vignette eskil={false} offset={0.28} darkness={0.36} />
    </EffectComposer>
  );
};

class WebGLErrorBoundary extends Component<
  { children: ReactNode; language: 'ru' | 'en' },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; language: 'ru' | 'en' }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-black text-center p-6">
          <div className="max-w-sm border border-[#262626] bg-[#0a0a0a] p-6">
            <p className="text-sm font-medium text-white">
              {this.props.language === 'ru' ? '3D-сцена недоступна' : '3D Viewport Unavailable'}
            </p>
            <p className="mt-2 text-xs text-[#8a8a8a]">
              {this.props.language === 'ru'
                ? 'Проверьте поддержку аппаратного ускорения WebGL в браузере и обновите страницу.'
                : 'Please verify WebGL hardware acceleration is enabled in your browser and reload.'}
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const SceneCanvas: React.FC<SceneCanvasProps> = ({
  build,
  controls,
  settings,
  estimatedWattageW,
}) => {
  const orbitRef = useRef<OrbitControlsImpl | null>(null);
  const [liveFps, setLiveFps] = useState<number>(60);

  const { graphicsQuality, studioLightTone, starfieldEnabled, autoRotate, showViewportFps } =
    settings;

  const dpr: [number, number] =
    graphicsQuality === 'ultra'
      ? [1, 2]
      : graphicsQuality === 'high'
        ? [1, 1.5]
        : [1, 1.15];

  const envResolution =
    graphicsQuality === 'ultra' ? 1024 : graphicsQuality === 'high' ? 512 : 256;

  const shadowMapSize: [number, number] =
    graphicsQuality === 'ultra' ? [2048, 2048] : [1024, 1024];

  const shadowsEnabled = graphicsQuality !== 'standard';

  // Studio Lightformer & Key Light color grading by user tone preference
  const tonePalette =
    studioLightTone === 'cool'
      ? {
          overhead: '#f0f7ff',
          key: '#e0eeff',
          rim: '#bfdbfe',
          back: '#c7d2fe',
          dirKey: '#eef5ff',
        }
      : studioLightTone === 'warm'
        ? {
            overhead: '#fffaf2',
            key: '#ffeed8',
            rim: '#e2e8f0',
            back: '#fde6c4',
            dirKey: '#fff6ea',
          }
        : {
            overhead: '#ffffff',
            key: '#f6f8fc',
            rim: '#dbeafe',
            back: '#e2e8f0',
            dirKey: '#ffffff',
          };

  const qualityBadge =
    graphicsQuality === 'ultra'
      ? 'ULTRA · N8AO · 1K HDRI'
      : graphicsQuality === 'high'
        ? 'HIGH · 512 HDRI'
        : 'STANDARD';

  return (
    <WebGLErrorBoundary language={settings.language}>
      <div className="relative h-full w-full bg-black">
        <Canvas
          shadows={shadowsEnabled}
          dpr={dpr}
          camera={{ position: [3.55, 1.25, 6.1], fov: 38, near: 0.1, far: 160 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
            powerPreference: 'high-performance',
          }}
        >
          {/* Pure #000000 cosmic background */}
          <color attach="background" args={['#000000']} />

          {showViewportFps && <FpsSampler onSample={setLiveFps} />}

          {/* Optional calm 3D deep-space starfield */}
          {starfieldEnabled && <Starfield quality={graphicsQuality} />}

          {/* 1K Studio HDRI Reflection Environment */}
          <Environment resolution={envResolution} frames={1} key={`${envResolution}-${studioLightTone}`}>
            <Lightformer
              form="rect"
              intensity={2.7}
              position={[0, 8, 2]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[14, 4.5, 1]}
              color={tonePalette.overhead}
            />
            <Lightformer
              form="rect"
              intensity={2.2}
              position={[7, 3, 6]}
              rotation={[0, -Math.PI / 4, 0]}
              scale={[6.5, 8.5, 1]}
              color={tonePalette.key}
            />
            <Lightformer
              form="rect"
              intensity={1.75}
              position={[-7, 2.5, 3]}
              rotation={[0, Math.PI / 2.4, 0]}
              scale={[5.5, 8.5, 1]}
              color={tonePalette.rim}
            />
            <Lightformer
              form="ring"
              intensity={1.5}
              position={[0, 1.5, 9]}
              rotation={[0, Math.PI, 0]}
              scale={6.2}
              color={tonePalette.overhead}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              position={[0, 3, -8]}
              rotation={[0, 0, 0]}
              scale={[10, 5.5, 1]}
              color={tonePalette.back}
            />
            <Lightformer
              form="rect"
              intensity={1.85}
              position={[-8, 3.2, -5.5]}
              rotation={[0, Math.PI / 3, 0]}
              scale={[6.5, 7.5, 1]}
              color={tonePalette.rim}
            />
          </Environment>

          {/* Calibrated 360-degree studio lighting (illuminates front, interior, rear I/O & back cover!) */}
          <ambientLight intensity={0.32} color="#f1f5f9" />
          <directionalLight
            position={[5.5, 7.5, 6.5]}
            intensity={1.6}
            color={tonePalette.dirKey}
            castShadow={shadowsEnabled}
            shadow-mapSize={shadowMapSize}
            shadow-bias={-0.0003}
          />
          <directionalLight position={[-6, 3.5, 4]} intensity={0.76} color={tonePalette.rim} />
          <directionalLight position={[-5.8, 4.2, -6.5]} intensity={1.05} color={tonePalette.back} />
          <directionalLight position={[0, -3, 5]} intensity={0.28} color="#cbd5e1" />

          {/* Main 3D PC Assembly or Single Component Inspector */}
          <PCAssembly
            build={build}
            controls={controls}
            estimatedWattageW={estimatedWattageW}
            quality={graphicsQuality}
            temperatureUnit={settings.temperatureUnit}
          />

          {/* Grounded Soft Contact Shadows */}
          {shadowsEnabled && (
            <ContactShadows
              position={[0, controls.viewMode === 'assembly' ? -2.45 : -1.75, 0]}
              opacity={0.58}
              scale={12}
              blur={2.2}
              far={4.5}
              resolution={graphicsQuality === 'ultra' ? 512 : 256}
              color="#000000"
            />
          )}

          {/* Smooth 360° OrbitControls with optional turntable auto-rotate */}
          <OrbitControls
            ref={orbitRef}
            makeDefault
            enableDamping
            dampingFactor={0.06}
            rotateSpeed={0.78}
            zoomSpeed={0.85}
            minDistance={1.5}
            maxDistance={13.5}
            enablePan={false}
            autoRotate={autoRotate}
            autoRotateSpeed={0.85}
          />

          <CameraRig controls={controls} orbitRef={orbitRef} />

          {/* N8AO + Selective Bloom + Subtle Cinema Vignette */}
          <PostProcessingPipeline settings={settings} />
        </Canvas>

        {/* Optional Live 3D Render Performance Pill */}
        {showViewportFps && (
          <div className="pointer-events-none absolute right-4 top-12 z-10 border border-[#262626] bg-black/85 px-2.5 py-1 font-mono text-[10px] text-[#a3a3a3] backdrop-blur-sm">
            <span className="font-semibold text-white">{liveFps} FPS</span>
            <span className="mx-1.5 text-[#404040]">|</span>
            <span>{qualityBadge}</span>
          </div>
        )}
      </div>
    </WebGLErrorBoundary>
  );
};
