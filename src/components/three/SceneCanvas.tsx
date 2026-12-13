'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createStudioLighting } from './Lighting';
import { createSpiralScene, type SelectedCardInfo } from './SpiralScene';
import { createCameraController } from './CameraController';
import { evaluateScenePose } from '@/lib/animation';
import { disposeObject3D } from '@/lib/three-utils';
import type { Project } from '@/data/projects';

export interface SceneTelemetry {
  fps: number;
  dpr: number;
  bloomActive: boolean;
  webglSupported: boolean;
  ready: boolean;
}

interface SceneCanvasProps {
  introProgressRef: React.MutableRefObject<number>;
  postIntroFadeRef: React.MutableRefObject<number>;
  projects: Project[];
  reducedMotion: boolean;
  interactiveEnabled: boolean;
  clearSelectionSignal: number;
  flipSelectionSignal: number;
  onSelectCard?: (card: SelectedCardInfo | null) => void;
  onSlotsReady?: (slots: SelectedCardInfo[]) => void;
  onTelemetry?: (telemetry: SceneTelemetry) => void;
}

/**
 * Combines subtle film grain, velocity-driven radial chromatic aberration during
 * fast scroll dives, and soft edge vignette for cinematic depth.
 */
const CinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainIntensity: { value: 0.018 },
    uVelocity: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    uniform float uVelocity;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);

      // Velocity-reactive radial chromatic shift
      float shift = clamp(abs(uVelocity), 0.0, 1.0) * 0.0055 * dist;
      float r = texture2D(tDiffuse, vUv + dir * shift).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir * shift).b;
      vec3 col = vec3(r, g, b);

      // Subtle film grain
      float n = hash12(vUv * 512.0 + fract(uTime * 17.13)) - 0.5;
      col += n * uGrainIntensity;

      // Soft studio edge vignette
      float vig = 1.0 - smoothstep(0.45, 0.98, dist) * 0.24;
      col *= vig;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export default function SceneCanvas({
  introProgressRef,
  postIntroFadeRef,
  projects,
  reducedMotion,
  interactiveEnabled,
  clearSelectionSignal,
  flipSelectionSignal,
  onSelectCard,
  onSlotsReady,
  onTelemetry,
}: SceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const interactiveRef = useRef(interactiveEnabled);
  const clearFnRef = useRef<(() => void) | null>(null);
  const flipFnRef = useRef<(() => boolean) | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);
  const [isHoveringCard, setIsHoveringCard] = useState(false);
  const needsRenderRef = useRef(true);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    needsRenderRef.current = true;
  }, [reducedMotion]);

  useEffect(() => {
    interactiveRef.current = interactiveEnabled;
    if (!interactiveEnabled) {
      setIsHoveringCard(false);
    }
  }, [interactiveEnabled]);

  useEffect(() => {
    if (clearSelectionSignal > 0) {
      clearFnRef.current?.();
      needsRenderRef.current = true;
    }
  }, [clearSelectionSignal]);

  useEffect(() => {
    if (flipSelectionSignal > 0) {
      flipFnRef.current?.();
      needsRenderRef.current = true;
    }
  }, [flipSelectionSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!detectWebGLSupport()) {
      setWebglFallback(true);
      onTelemetry?.({
        fps: 0,
        dpr: 1,
        bloomActive: false,
        webglSupported: false,
        ready: true,
      });
      return;
    }

    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const baseMaxDpr = isMobile ? 1.75 : 2.0;
    let renderScale = 1.0;
    let currentDpr = Math.min(window.devicePixelRatio || 1, baseMaxDpr);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglFallback(true);
      onTelemetry?.({
        fps: 0,
        dpr: 1,
        bloomActive: false,
        webglSupported: false,
        ready: true,
      });
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(currentDpr * renderScale);
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030714');
    scene.fog = new THREE.FogExp2('#030714', 0.011);

    const camera = new THREE.PerspectiveCamera(
      54,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.5,
      260
    );

    const lighting = createStudioLighting(renderer, scene);
    const spiral = createSpiralScene(isMobile, projects);
    const cameraCtrl = createCameraController(camera, scene);
    clearFnRef.current = spiral.clearManualSelection;
    flipFnRef.current = spiral.flipActiveCard;
    onSlotsReady?.(spiral.slotInfos);

    scene.add(spiral.group);

    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * currentDpr)),
      Math.max(1, Math.floor(window.innerHeight * currentDpr)),
      {
        type: THREE.HalfFloatType,
        samples: isMobile ? 0 : 4,
      }
    );

    const composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(currentDpr * renderScale);
    composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      isMobile ? 0.16 : 0.28,
      0.38,
      0.84
    );
    const postPass = new ShaderPass(CinematicPostShader);
    const outputPass = new OutputPass();

    let bloomEnabled = !isMobile && !reducedMotionRef.current;
    bloomPass.enabled = bloomEnabled;
    postPass.enabled = !reducedMotionRef.current;

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(postPass);
    composer.addPass(outputPass);

    let disposed = false;
    let rafId = 0;
    let isTabVisible = !document.hidden;
    let clockTime = 0;
    let lastTimestamp = performance.now();

    let pointerX = 0;
    let pointerY = 0;

    // Inertial scroll momentum smoothing (eliminates stepped scroll-wheel feel)
    let smoothedIntro = introProgressRef.current;
    let smoothedFade = postIntroFadeRef.current;
    let scrollVelocity = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let frameCount = 0;
    let fpsAccum = 0;
    let lowFpsStrikes = 0;

    const applySize = () => {
      const w = window.innerWidth;
      const h = Math.max(1, window.innerHeight);
      const mobileNow = w <= 768;
      currentDpr = Math.min(window.devicePixelRatio || 1, mobileNow ? 1.75 : 2.0);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(currentDpr * renderScale);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(currentDpr * renderScale);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
      needsRenderRef.current = true;
    };

    const pickCardAt = (clientX: number, clientY: number): THREE.Object3D | null => {
      pointerNdc.set(
        (clientX / Math.max(1, window.innerWidth)) * 2 - 1,
        -(clientY / Math.max(1, window.innerHeight)) * 2 + 1
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(spiral.pickables, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;

      if (interactiveRef.current) {
        const hit = pickCardAt(e.clientX, e.clientY);
        spiral.setHoveredMesh(hit);
        setIsHoveringCard(!!hit);
      } else {
        spiral.setHoveredMesh(null);
      }

      needsRenderRef.current = true;
      ensureLoopRunning();
    };

    const onCanvasClick = (e: MouseEvent) => {
      if (!interactiveRef.current) return;
      const hit = pickCardAt(e.clientX, e.clientY);
      const selected = spiral.selectCardByMesh(hit);
      onSelectCard?.(selected);
      needsRenderRef.current = true;
      ensureLoopRunning();
    };

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        lastTimestamp = performance.now();
        needsRenderRef.current = true;
        ensureLoopRunning();
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onScrollTriggerPing = () => {
      needsRenderRef.current = true;
      ensureLoopRunning();
    };

    const renderFrame = (now: number) => {
      if (disposed || !isTabVisible) {
        rafId = 0;
        return;
      }

      const rawDt = (now - lastTimestamp) * 0.001;
      lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      const targetIntro = introProgressRef.current;
      const targetFade = postIntroFadeRef.current;
      const reduced = reducedMotionRef.current;

      const momFactor = reduced ? 1 : 1 - Math.exp(-7.2 * dt);
      const prevIntro = smoothedIntro;
      smoothedIntro += (targetIntro - smoothedIntro) * momFactor;
      smoothedFade += (targetFade - smoothedFade) * momFactor;

      const instVel = (smoothedIntro - prevIntro) / Math.max(dt, 0.001);
      scrollVelocity += (instVel - scrollVelocity) * (1 - Math.exp(-10 * dt));

      const pose = evaluateScenePose(smoothedIntro, smoothedFade);

      const isIdleSettled =
        smoothedFade > 0.96 &&
        Math.abs(targetIntro - smoothedIntro) < 0.0005 &&
        Math.abs(scrollVelocity) < 0.001 &&
        !needsRenderRef.current;

      if (!reduced && smoothedFade < 0.96) {
        clockTime += dt;
      }

      lighting.setIntensity(pose.sceneDominance);

      const cameraStillMoving = cameraCtrl.update(
        pose,
        pointerX,
        pointerY,
        scrollVelocity,
        dt,
        camera.aspect,
        reduced
      );

      spiral.update(pose, camera, dt, clockTime, reduced);

      const scrollSettling =
        Math.abs(targetIntro - smoothedIntro) > 0.0004 ||
        Math.abs(scrollVelocity) > 0.002;

      if (scrollSettling || cameraStillMoving || !reduced || needsRenderRef.current) {
        postPass.uniforms.uTime.value = clockTime;
        postPass.uniforms.uVelocity.value = Math.min(1, Math.abs(scrollVelocity) * 2.4);
        postPass.enabled = !reduced && smoothedFade < 0.94;
        bloomPass.enabled = bloomEnabled && !reduced && smoothedFade < 0.88;

        if (bloomPass.enabled || postPass.enabled) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }

        needsRenderRef.current = false;
      }

      frameCount++;
      fpsAccum += rawDt;
      if (fpsAccum >= 1.0) {
        const fps = Math.round(frameCount / fpsAccum);
        if (fps < 40 && !reduced) {
          lowFpsStrikes++;
          if (lowFpsStrikes === 1 && renderScale > 0.8) {
            renderScale = 0.8;
            applySize();
          } else if (lowFpsStrikes >= 2 && bloomEnabled) {
            bloomEnabled = false;
            bloomPass.enabled = false;
          }
        } else {
          lowFpsStrikes = 0;
        }
        onTelemetry?.({
          fps,
          dpr: Number((currentDpr * renderScale).toFixed(2)),
          bloomActive: bloomEnabled && bloomPass.enabled,
          webglSupported: true,
          ready: true,
        });
        frameCount = 0;
        fpsAccum = 0;
      }

      if (!isIdleSettled && (!reduced || cameraStillMoving || scrollSettling)) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const ensureLoopRunning = () => {
      if (!rafId && !disposed && isTabVisible) {
        lastTimestamp = performance.now();
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    window.addEventListener('resize', applySize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('click', onCanvasClick);
    window.addEventListener('scroll', onScrollTriggerPing, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Immediate first frame paint
    const initPose = evaluateScenePose(introProgressRef.current, postIntroFadeRef.current);
    cameraCtrl.update(initPose, 0, 0, 0, 0.016, camera.aspect, true);
    spiral.update(initPose, camera, 0.016, 0, reducedMotionRef.current);
    renderer.render(scene, camera);

    const boot = async () => {
      if (!disposed) {
        onTelemetry?.({
          fps: 60,
          dpr: Number((currentDpr * renderScale).toFixed(2)),
          bloomActive: bloomEnabled,
          webglSupported: true,
          ready: true,
        });
        ensureLoopRunning();
      }
      try {
        if (typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(scene, camera);
        }
      } catch {
        // Fallback smoothly if driver skips compileAsync
      }
    };

    boot();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', applySize);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onCanvasClick);
      window.removeEventListener('scroll', onScrollTriggerPing);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      spiral.dispose();
      lighting.dispose();
      disposeObject3D(scene);
      composer.dispose();
      rt.dispose();
      renderer.dispose();
    };
  }, [introProgressRef, postIntroFadeRef, projects, onSelectCard, onSlotsReady, onTelemetry]);

  if (webglFallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center bg-[#030714]"
      >
        <div className="relative h-72 w-72 rounded-full border border-[#2c82f6]/35 bg-[radial-gradient(circle,rgba(27,118,232,0.35),transparent_70%)]" />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 h-full w-full ${
        interactiveEnabled
          ? isHoveringCard
            ? 'pointer-events-auto cursor-pointer'
            : 'pointer-events-auto'
          : 'pointer-events-none'
      }`}
    />
  );
}
