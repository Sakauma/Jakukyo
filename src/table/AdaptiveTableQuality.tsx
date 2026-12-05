import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { DirectionalLight } from 'three';
import { createFrameQualityController, initialTableQuality, TABLE_QUALITY } from './adaptiveQuality';
import type { TableQuality } from './adaptiveQuality';
import type { TableTheme } from './themes';

export function deviceTableQuality(): TableQuality {
  const device = navigator as Navigator & { deviceMemory?: number };
  const compact = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 1100 && window.innerHeight <= 500;
  return initialTableQuality({ compact, cores: device.hardwareConcurrency, memory: device.deviceMemory });
}

export function AdaptiveTableQuality({ theme, onDpr }: { theme: TableTheme; onDpr: (ratio: number) => void }) {
  const { gl, size, setDpr } = useThree();
  const [quality, setQuality] = useState(deviceTableQuality);
  const [controller] = useState(() => createFrameQualityController(quality));
  const light = useRef<DirectionalLight>(null);
  const displayRatio = useRef(window.devicePixelRatio);
  const profile = TABLE_QUALITY[quality];
  const shadowSize = theme.pixel ? 512 : profile.shadowSize;
  // Canvas owns its DPR and follows display/zoom changes. Pixel art is a texture
  // style, never a downsample of the whole frame (especially the small discards).
  useLayoutEffect(() => { onDpr(profile.pixelRatio); }, [onDpr, profile.pixelRatio]);
  useEffect(() => {
    controller.reset(performance.now());
    const visibility = () => controller.reset(performance.now());
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [controller]);
  useEffect(() => { controller.reset(performance.now(), 1800); }, [controller, size.width, size.height, theme.pixel]);
  useEffect(() => {
    gl.domElement.dataset.tableQuality = theme.pixel ? 'pixel' : profile.name;
    gl.domElement.dataset.shadowSize = String(shadowSize);
    if (light.current) {
      light.current.shadow.map?.dispose(); light.current.shadow.map = null;
      light.current.shadow.mapPass?.dispose(); light.current.shadow.mapPass = null;
      light.current.shadow.mapSize.set(shadowSize, shadowSize);
      light.current.shadow.needsUpdate = true;
    }
    gl.shadowMap.needsUpdate = true;
  }, [gl, profile, shadowSize, theme.pixel]);
  // Canvas follows the display through a resolution media query, which not every engine
  // reports and which device emulation changes silently. One comparison per rendered frame
  // keeps the buffer at the native ratio after zoom, a monitor swap or an emulated display.
  useFrame(() => {
    if (window.devicePixelRatio === displayRatio.current) return;
    displayRatio.current = window.devicePixelRatio;
    setDpr([1, theme.pixel ? 2 : profile.pixelRatio] as [number, number]);
  });
  useFrame((_, delta) => {
    if (theme.pixel) return;
    const next = controller.sample(performance.now(), delta, !document.hidden);
    if (next !== quality) setQuality(next);
  });
  // Classic play lights the tilted hand from the player's side, so standing faces
  // read as clearly as the flat rivers. The lamp sits low and well to the left,
  // so every tile throws a shadow the player can actually see. Pixel print keeps
  // its own fixed angle.
  const position: [number, number, number] = theme.pixel ? [-6.5, 11, 5] : [-8.5, 8, 6];
  const reach = theme.pixel ? 9.5 : 10.5;
  return <directionalLight ref={light} position={position} intensity={theme.pixel ? 1.9 : 1.5} color={theme.light} castShadow
    shadow-mapSize={[shadowSize, shadowSize]} shadow-camera-left={-reach} shadow-camera-right={reach}
    shadow-camera-top={reach} shadow-camera-bottom={-reach} shadow-camera-near={1} shadow-camera-far={32}
    shadow-bias={-.0001} shadow-normalBias={.009} shadow-radius={theme.pixel ? 1 : 6} />;
}
