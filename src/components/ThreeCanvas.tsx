import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useTheme } from '../context/ThemeContext';
import { useCmsPortfolio } from '../context/CmsContext';
import {
  getSceneDirectorTarget,
  getShaderBackdropWeightsForPreset,
  lerpSceneScalar,
  type SceneEnvironmentState,
} from '../utils/sceneDirector';
import { createFloorGridShader } from '../shaders/floorGridShader';
import { readLiveScrollVelocity } from '../utils/scrollPhysics';

// Module-level pre-allocated math scratchpads (zero GC pressure inside animation tick)
const _instanceDummy = new THREE.Object3D();
const _instanceColor = new THREE.Color();

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererName = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererName);
  } catch {
    return false;
  }
}

function createCircularParticleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
  gradient.addColorStop(0.62, 'rgba(255, 255, 255, 0.32)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function getHeroCanvasColors(variant: string, dark: boolean) {
  if (variant === 'aurora') {
    return {
      pointHex: 0x2dd4bf,
      lineHex: 0x14b8a6,
      primary: '#0f766e',
      secondary: '#14b8a6',
      accent: '#34d399',
      ringA: 0x2dd4bf,
      ringB: 0x34d399,
      halo: 0x5eead4,
      rim: 0x2dd4bf,
      emissive: 0x10b981,
    };
  }
  if (variant === 'midnight') {
    return {
      pointHex: 0x7dd3fc,
      lineHex: 0x3b82f6,
      primary: '#1d4ed8',
      secondary: '#3b82f6',
      accent: '#7dd3fc',
      ringA: 0x60a5fa,
      ringB: 0x7dd3fc,
      halo: 0x93c5fd,
      rim: 0x7dd3fc,
      emissive: 0x2563eb,
    };
  }
  if (variant === 'cosmic-blue') {
    return {
      pointHex: 0x38bdf8,
      lineHex: 0x0284c7,
      primary: '#0369a1',
      secondary: '#0ea5e9',
      accent: '#7dd3fc',
      ringA: 0x38bdf8,
      ringB: 0x60a5fa,
      halo: 0x7dd3fc,
      rim: 0x38bdf8,
      emissive: 0x0284c7,
    };
  }
  if (variant === 'monochrome') {
    return {
      pointHex: 0xd4d4d8,
      lineHex: 0x71717a,
      primary: '#3f3f46',
      secondary: '#a1a1aa',
      accent: '#f4f4f5',
      ringA: 0xd4d4d8,
      ringB: 0xa1a1aa,
      halo: 0xe4e4e7,
      rim: 0xd4d4d8,
      emissive: 0x71717a,
    };
  }
  return {
    pointHex: dark ? 0x818cf8 : 0x4f46e5,
    lineHex: dark ? 0x6366f1 : 0x4338ca,
    primary: dark ? '#4f46e5' : '#4338ca',
    secondary: dark ? '#06b6d4' : '#0e7490',
    accent: dark ? '#818cf8' : '#4f46e5',
    ringA: 0x818cf8,
    ringB: 0x22d3ee,
    halo: 0x38bdf8,
    rim: 0x22d3ee,
    emissive: 0x0ea5e9,
  };
}

const CORE_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uMorphMode;
  uniform float uPointerGlow;
  uniform float uSceneMorph;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;
  varying float vDisplacement;

  float harmonicField(vec3 p) {
    float waveA = sin(p.x * 1.45 + uTime * 1.15) * cos(p.y * 1.35 - uTime * 0.9) * sin(p.z * 1.55 + uTime * 1.05);
    float waveB = sin(length(p.xy) * 2.2 - uTime * 1.4) * 0.38;
    float swirl = sin(atan(p.y, p.x) * 3.0 + p.z * 1.8 - uTime * 1.25) * 0.28;
    return mix(waveA, waveA * 0.55 + waveB + swirl * uSceneMorph, clamp(uMorphMode + uSceneMorph * 0.35, 0.0, 1.0));
  }

  void main() {
    vLocalPos = position;
    float amp = uAmplitude * (1.0 + uPointerGlow * 0.32 + uSceneMorph * 0.18);
    float disp = harmonicField(position) * amp;
    vDisplacement = disp;
    vec3 displaced = position + normal * disp;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPosition = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CORE_FRAGMENT_SHADER = `
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uPointerGlow;
  uniform float uScenePulse;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec3 vLocalPos;
  varying float vDisplacement;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float ndv = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 2.25);
    float fresnelTight = pow(1.0 - ndv, 4.0);
    float flowBand = 0.5 + 0.5 * sin(vLocalPos.x * 1.8 + vLocalPos.y * 2.1 - uTime * 1.65);
    float scanline = 0.5 + 0.5 * sin(vLocalPos.y * 3.6 - uTime * 2.2);
    float shimmer = 0.5 + 0.5 * sin(vLocalPos.x * 2.4 + vLocalPos.z * 2.1 + uTime * 1.35);
    float mixFactor = clamp(0.36 + vDisplacement * 0.42 + fresnel * 0.52 + flowBand * 0.14, 0.0, 1.0);
    vec3 baseColor = mix(uPrimaryColor, uSecondaryColor, mixFactor);
    baseColor = mix(baseColor, uAccentColor, fresnel * (0.4 + shimmer * 0.24 + uPointerGlow * 0.26) * scanline);
    // Subtle chromatic edge dispersion without harsh neon saturation
    vec3 chromaRim = vec3(
      uAccentColor.r * fresnelTight,
      uSecondaryColor.g * fresnel,
      uPrimaryColor.b * pow(1.0 - ndv, 1.6)
    ) * (0.48 + uScenePulse * 0.45 + uPointerGlow * 0.35);
    vec3 rimGlow = mix(uSecondaryColor, uAccentColor, shimmer * 0.45) * fresnel * (0.58 + uPointerGlow * 0.34 + uScenePulse * 0.2);
    vec3 finalColor = baseColor + rimGlow + chromaRim;
    float alpha = clamp(uOpacity + fresnel * (0.36 + uPointerGlow * 0.14), 0.14, 0.94);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const BACKDROP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// 3-octave domain-warped FBM atmospheric fluid backdrop (single draw call inside existing WebGL context)
const BACKDROP_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform float uFluidStrength;
  uniform float uWarpScale;
  uniform float uDarkMode;
  varying vec2 vUv;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += amp * valueNoise(p);
      p = rot * p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * uWarpScale;
    p += uPointer * 0.14;

    float t = uTime * 0.22;
    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.6)),
      fbm(p + vec2(4.2, -t * 0.5))
    );
    vec2 r = vec2(
      fbm(p + 2.1 * q + vec2(1.7, 9.2) + t * 0.35),
      fbm(p + 2.1 * q + vec2(8.3, 2.8) - t * 0.28)
    );
    float field = fbm(p + 1.8 * r);

    // Subtle soft radial falloff biased toward upper-right sculptural zone
    float vignette = 1.0 - smoothstep(0.28, 1.18, length((vUv - vec2(0.58, 0.46)) * vec2(1.15, 1.35)));
    float ribbon = smoothstep(0.22, 0.86, field);

    vec3 col = mix(uPrimaryColor, uSecondaryColor, smoothstep(0.2, 0.8, q.x));
    col = mix(col, uAccentColor, smoothstep(0.35, 0.92, r.y) * 0.55);

    // Fine tonal filament highlight + subtle topographic iso-contour ripples
    float filament = pow(clamp(1.0 - abs(field - 0.54) * 4.5, 0.0, 1.0), 3.0);
    float iso = smoothstep(0.92, 0.99, abs(sin(field * 24.0 - t * 1.1)));
    col += uAccentColor * (filament * (0.3 * uDarkMode + 0.09) + iso * (0.14 * uDarkMode + 0.04));

    float baseAlpha = mix(0.09, 0.24, uDarkMode);
    float alpha = clamp((ribbon + iso * 0.16) * vignette * uFluidStrength * baseAlpha, 0.0, 0.32);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Lightweight atmospheric fluid backdrop for weak, mobile, and software-GL devices
const BACKDROP_FRAGMENT_SHADER_LITE = `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uResolution;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform float uFluidStrength;
  uniform float uWarpScale;
  uniform float uDarkMode;
  varying vec2 vUv;

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0) * (uWarpScale * 0.85);
    p += uPointer * 0.1;

    float t = uTime * 0.24;
    float waveA = sin(p.x * 1.6 + t) * cos(p.y * 1.3 - t * 0.7);
    float waveB = sin((p.x - p.y) * 1.15 - t * 0.55);
    float field = 0.5 + 0.28 * waveA + 0.22 * waveB;

    float vignette = 1.0 - smoothstep(0.28, 1.18, length((vUv - vec2(0.58, 0.46)) * vec2(1.15, 1.35)));
    float ribbon = smoothstep(0.22, 0.86, field);

    vec3 col = mix(uPrimaryColor, uSecondaryColor, smoothstep(0.2, 0.8, 0.5 + 0.5 * waveA));
    col = mix(col, uAccentColor, smoothstep(0.35, 0.92, 0.5 + 0.5 * waveB) * 0.5);

    float baseAlpha = mix(0.08, 0.22, uDarkMode);
    float alpha = clamp(ribbon * vignette * uFluidStrength * baseAlpha, 0.0, 0.28);
    gl_FragColor = vec4(col, alpha);
  }
`;


export const ThreeCanvas: React.FC = () => {
  const hostRef = useRef<HTMLDivElement>(null);
  const { isDark, themeVariant } = useTheme();
  const { effectiveAnimationIntensity, effectiveDesignSettings, visitorPreferences } = useCmsPortfolio();
  const isDarkRef = useRef<boolean>(isDark);
  const themeVariantRef = useRef<string>(themeVariant);
  const intensityRef = useRef(effectiveAnimationIntensity);
  const bgModeRef = useRef(effectiveDesignSettings.effectiveBackgroundMode);
  const presetIdRef = useRef<string | undefined>(visitorPreferences.environmentPresetId);
  const showGridRef = useRef(effectiveDesignSettings.effectiveShowBackgroundGrid);
  const scrollFxRef = useRef(effectiveDesignSettings.effectiveEnableScrollEffects);
  const primaryColorRef = useRef(effectiveDesignSettings.primaryColor);
  const secondaryColorRef = useRef(effectiveDesignSettings.secondaryColor);
  const accentColorRef = useRef(effectiveDesignSettings.accentColor);
  const scrollYRef = useRef<number>(0);
  const activeSectionRef = useRef<string>('home');
  const [sceneDirectorState, setSceneDirectorState] = useState<SceneEnvironmentState>('hero');
  const [webglStatus, setWebglStatus] = useState<'loading' | 'ready' | 'static'>('loading');

  const scenePreset = effectiveDesignSettings.effectiveThreeScenePreset;
  const particleScale = effectiveDesignSettings.effectiveParticleIntensity / 100;

  useEffect(() => {
    isDarkRef.current = isDark;
    themeVariantRef.current = themeVariant;
  }, [isDark, themeVariant]);

  useEffect(() => {
    intensityRef.current = effectiveAnimationIntensity;
  }, [effectiveAnimationIntensity]);

  useEffect(() => {
    bgModeRef.current = effectiveDesignSettings.effectiveBackgroundMode;
    presetIdRef.current = visitorPreferences.environmentPresetId;
  }, [effectiveDesignSettings.effectiveBackgroundMode, visitorPreferences.environmentPresetId]);

  useEffect(() => {
    showGridRef.current = effectiveDesignSettings.effectiveShowBackgroundGrid;
    scrollFxRef.current = effectiveDesignSettings.effectiveEnableScrollEffects;
  }, [
    effectiveDesignSettings.effectiveShowBackgroundGrid,
    effectiveDesignSettings.effectiveEnableScrollEffects,
  ]);

  useEffect(() => {
    primaryColorRef.current = effectiveDesignSettings.primaryColor;
    secondaryColorRef.current = effectiveDesignSettings.secondaryColor;
    accentColorRef.current = effectiveDesignSettings.accentColor;
  }, [
    effectiveDesignSettings.primaryColor,
    effectiveDesignSettings.secondaryColor,
    effectiveDesignSettings.accentColor,
  ]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (
      effectiveAnimationIntensity === 'off' ||
      effectiveDesignSettings.effectiveBackgroundMode === 'minimal' ||
      effectiveDesignSettings.highContrastMode
    ) {
      setWebglStatus('static');
      return;
    }

    const width = Math.max(320, host.clientWidth || window.innerWidth);
    const height = Math.max(320, host.clientHeight || 640);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(56, width / height, 0.1, 1000);
    camera.position.set(0, 0, 78);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglStatus('static');
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);
    const isWeakDevice =
      isSoftwareGl ||
      (typeof navigator !== 'undefined' &&
        Boolean(navigator.hardwareConcurrency) &&
        navigator.hardwareConcurrency <= 4) ||
      width < 768;
    renderer.setPixelRatio(isWeakDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    while (host.firstChild) {
      host.removeChild(host.firstChild);
    }
    host.appendChild(renderer.domElement);

    // Skip expensive PMREM RoomEnvironment offscreen bake on software GL or minimal motion
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl && effectiveAnimationIntensity !== 'minimal') {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(24, 32, 42);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.9);
    rimLight.position.set(-28, -16, 20);
    scene.add(rimLight);

    // Procedural GLSL Domain-Warped FBM Atmospheric Backdrop Plane (reuses hero WebGL context)
    const backdropZ = -46;
    const initialBackdropWeights = getShaderBackdropWeightsForPreset(
      presetIdRef.current,
      bgModeRef.current
    );
    const computeBackdropSize = (aspect: number) => {
      const dist = camera.position.z - backdropZ;
      const frustumH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
      return { w: frustumH * aspect * 1.16, h: frustumH * 1.16 };
    };
    const initialBackdropSize = computeBackdropSize(width / height);
    const backdropUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) },
      uPrimaryColor: { value: new THREE.Color(primaryColorRef.current || '#4f46e5') },
      uSecondaryColor: { value: new THREE.Color(secondaryColorRef.current || '#06b6d4') },
      uAccentColor: { value: new THREE.Color(accentColorRef.current || '#818cf8') },
      uFluidStrength: { value: isSoftwareGl ? initialBackdropWeights.fluidStrength * 0.65 : initialBackdropWeights.fluidStrength },
      uWarpScale: { value: initialBackdropWeights.warpScale },
      uDarkMode: { value: isDarkRef.current ? 1.0 : 0.0 },
    };
    const backdropGeo = new THREE.PlaneGeometry(1, 1);
    const backdropMat = new THREE.ShaderMaterial({
      uniforms: backdropUniforms,
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: isWeakDevice ? BACKDROP_FRAGMENT_SHADER_LITE : BACKDROP_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const backdropMesh = new THREE.Mesh(backdropGeo, backdropMat);
    backdropMesh.position.set(0, 0, backdropZ);
    backdropMesh.scale.set(initialBackdropSize.w, initialBackdropSize.h, 1);
    backdropMesh.renderOrder = -10;
    backdropMesh.visible = initialBackdropWeights.fluidStrength > 0.01;
    scene.add(backdropMesh);

    // Composite Parametric 3D Centerpiece Group (shader core + wireframe cage + gimbals + halo + needles + InstancedMesh satellites)
    const coreGroup = new THREE.Group();
    const getCoreBase = (w: number) => ({
      x: w < 768 ? 10 : w < 1024 ? 12 : 18,
      y: w < 768 ? -32 : 3.0,
      scale: w < 768 ? 0.62 : w < 1024 ? 0.85 : 0.94,
      fade: w < 768 ? 0.55 : 1.0,
    });
    let coreBase = getCoreBase(width);
    coreGroup.position.set(coreBase.x, coreBase.y, -6);
    coreGroup.scale.setScalar(coreBase.scale);

    const shaderUniforms = {
      uTime: { value: 0 },
      uAmplitude: {
        value: isSoftwareGl
          ? 0.22
          : scenePreset === 'prism_monolith'
            ? 0.28
            : scenePreset === 'nexus_helix'
              ? 0.32
              : 0.45,
      },
      uMorphMode: {
        value:
          scenePreset === 'neural_lattice'
            ? 1.0
            : scenePreset === 'nexus_helix'
              ? 0.72
              : scenePreset === 'prism_monolith'
                ? 0.5
                : 0.0,
      },
      uPointerGlow: { value: 0 },
      uSceneMorph: { value: 0.2 },
      uScenePulse: { value: 0.15 },
      uPrimaryColor: { value: new THREE.Color(primaryColorRef.current || '#4f46e5') },
      uSecondaryColor: { value: new THREE.Color(secondaryColorRef.current || '#06b6d4') },
      uAccentColor: { value: new THREE.Color(accentColorRef.current || '#818cf8') },
      uOpacity: { value: isDarkRef.current ? 0.48 : 0.32 },
    };

    const coreGeo =
      scenePreset === 'prism_monolith'
        ? new THREE.OctahedronGeometry(7.2, isSoftwareGl ? 1 : 2)
        : scenePreset === 'nexus_helix'
          ? new THREE.TorusKnotGeometry(5.6, 1.25, isSoftwareGl ? 56 : 96, isSoftwareGl ? 10 : 16, 2, 3)
          : new THREE.IcosahedronGeometry(6.6, isSoftwareGl ? 2 : 3);
    if (scenePreset === 'prism_monolith') {
      coreGeo.scale(0.86, 1.38, 0.86);
    }

    const coreShaderMat = new THREE.ShaderMaterial({
      uniforms: shaderUniforms,
      vertexShader: CORE_VERTEX_SHADER,
      fragmentShader: CORE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreShaderMat);

    const cageGeo =
      scenePreset === 'prism_monolith'
        ? new THREE.OctahedronGeometry(11.0, 1)
        : new THREE.IcosahedronGeometry(10.6, scenePreset === 'neural_lattice' ? 2 : 1);
    if (scenePreset === 'prism_monolith') {
      cageGeo.scale(0.92, 1.24, 0.92);
    }
    const cageMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(secondaryColorRef.current || '#06b6d4'),
      metalness: 0.48,
      roughness: 0.45,
      wireframe: true,
      transparent: true,
      opacity: scenePreset === 'neural_lattice' ? 0.3 : 0.24,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);

    const ringGeoA = new THREE.TorusGeometry(14.5, 0.16, 10, 56);
    const ringMatA = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      metalness: 0.75,
      roughness: 0.28,
      transparent: true,
      opacity: 0.44,
    });
    const ringMeshA = new THREE.Mesh(ringGeoA, ringMatA);
    ringMeshA.rotation.x = Math.PI * 0.34;
    ringMeshA.rotation.y = Math.PI * 0.15;

    const ringGeoB = new THREE.TorusGeometry(18.2, 0.12, 8, 56);
    const ringMatB = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      metalness: 0.68,
      roughness: 0.35,
      transparent: true,
      opacity: 0.32,
    });
    const ringMeshB = new THREE.Mesh(ringGeoB, ringMatB);
    ringMeshB.rotation.x = -Math.PI * 0.28;
    ringMeshB.rotation.z = Math.PI * 0.24;

    // Diffraction Energy Halo disc
    const haloGeo = new THREE.RingGeometry(11.6, 13.4, 48);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI * 0.42;

    // Polar Calibration Needles
    const axisGeo = new THREE.CylinderGeometry(0.06, 0.06, 26, 8);
    const axisMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.25,
      transparent: true,
      opacity: 0.28,
    });
    const axisNeedle = new THREE.Mesh(axisGeo, axisMat);

    // Parametric Lissajous Energy Ribbon (gives distinctive multi-silhouette depth)
    const ribbonPoints: THREE.Vector3[] = [];
    const ribbonSamples = 64;
    for (let i = 0; i <= ribbonSamples; i++) {
      const t = (i / ribbonSamples) * Math.PI * 2;
      const rx = Math.sin(t * 2.0) * 12.6;
      const ry = Math.cos(t * 3.0) * 7.8;
      const rz = Math.sin(t * 2.0 + Math.PI * 0.5) * 10.4;
      ribbonPoints.push(new THREE.Vector3(rx, ry, rz));
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints, true);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 72, 0.14, 6, true);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentColorRef.current || '#818cf8'),
      metalness: 0.72,
      roughness: 0.22,
      emissive: new THREE.Color(secondaryColorRef.current || '#06b6d4'),
      emissiveIntensity: 0.26,
      transparent: true,
      opacity: scenePreset === 'nexus_helix' ? 0.42 : 0.24,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);

    // InstancedMesh orbital crystalline satellites (1 GPU draw call for all orbital nodes)
    const orbitalCount = isSoftwareGl
      ? 10
      : scenePreset === 'neural_lattice'
        ? 24
        : scenePreset === 'prism_monolith'
          ? 12
          : 18;
    const orbitalGeo = new THREE.OctahedronGeometry(0.56, 0);
    const orbitalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.45,
      roughness: 0.35,
      emissive: new THREE.Color(0x0ea5e9),
      emissiveIntensity: 0.28,
    });
    const orbitalInstances = new THREE.InstancedMesh(orbitalGeo, orbitalMat, orbitalCount);
    const orbitalSpecs: { radius: number; speed: number; phase: number; tilt: number; scale: number }[] = [];

    for (let i = 0; i < orbitalCount; i++) {
      const ratio = i / orbitalCount;
      const radius = 12.2 + (i % 3) * 3.1;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.11);
      const phase = ratio * Math.PI * 2;
      const tilt = ((i % 5) - 2) * 0.32;
      const scale = 0.72 + (i % 3) * 0.28;
      orbitalSpecs.push({ radius, speed, phase, tilt, scale });

      _instanceColor.set(i % 2 === 0 ? '#38bdf8' : '#818cf8');
      orbitalInstances.setColorAt(i, _instanceColor);
    }
    if (orbitalInstances.instanceColor) {
      orbitalInstances.instanceColor.needsUpdate = true;
    }

    const updateOrbitalInstances = (elapsed: number) => {
      for (let i = 0; i < orbitalCount; i++) {
        const s = orbitalSpecs[i];
        const a = s.phase + elapsed * s.speed;
        const x = Math.cos(a) * s.radius;
        const z = Math.sin(a) * s.radius;
        const y = Math.sin(a * 1.5 + s.phase) * s.radius * 0.32 * Math.sin(s.tilt + 0.6);
        _instanceDummy.position.set(x, y, z);
        _instanceDummy.rotation.set(elapsed * 0.6 + i, elapsed * 0.8 + i, 0);
        _instanceDummy.scale.setScalar(s.scale);
        _instanceDummy.updateMatrix();
        orbitalInstances.setMatrixAt(i, _instanceDummy.matrix);
      }
      orbitalInstances.instanceMatrix.needsUpdate = true;
    };
    updateOrbitalInstances(0);

    coreGroup.add(coreMesh, cageMesh, ringMeshA, ringMeshB, haloMesh, axisNeedle, ribbonMesh, orbitalInstances);
    scene.add(coreGroup);

    // Custom GLSL Perspective Floor-Grid Shader (dual-scale lines, radial pulse, pointer glow)
    const floorGrid = createFloorGridShader();
    scene.add(floorGrid.mesh);

    // Constellation particle field (adaptive count scaled by Software GL, weak devices & CMS particleIntensity)
    const rawCount = isWeakDevice || effectiveAnimationIntensity === 'minimal' ? 24 : 44;
    const particleCount =
      particleScale <= 0.02 ? 0 : Math.max(12, Math.round(rawCount * Math.max(0.25, particleScale)));
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(Math.max(1, particleCount) * 3);
    const velocities: { x: number; y: number; z: number }[] = [];

    for (let i = 0; i < particleCount; i++) {
      const ratio = (i + 0.5) / particleCount;
      const angle = i * 2.3999632;
      positions[i * 3] = Math.cos(angle) * (16 + ratio * 48);
      positions[i * 3 + 1] = (Math.sin(i * 1.7) * 0.5 + (ratio - 0.5)) * 72;
      positions[i * 3 + 2] = Math.sin(angle) * (10 + ratio * 22) - 8;

      velocities.push({
        x: Math.cos(i * 1.3) * 0.08,
        y: Math.sin(i * 2.1) * 0.08,
        z: Math.cos(i * 0.7) * 0.05,
      });
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const particleTexture = createCircularParticleTexture();
    const pMaterial = new THREE.PointsMaterial({
      color: isDarkRef.current ? 0x818cf8 : 0x4f46e5,
      size: particleTexture ? 3.2 : 2.0,
      map: particleTexture || undefined,
      alphaTest: particleTexture ? 0.02 : 0,
      depthWrite: false,
      transparent: true,
      opacity: isDarkRef.current ? 0.85 : 0.72,
      blending: isDarkRef.current ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const particles = new THREE.Points(geometry, pMaterial);
    particles.visible = particleCount > 0;
    scene.add(particles);

    const lineMaterial = new THREE.LineBasicMaterial({
      color: isDarkRef.current ? 0x6366f1 : 0x4338ca,
      transparent: true,
      opacity: isDarkRef.current ? 0.2 : 0.16,
      blending: isDarkRef.current ? THREE.AdditiveBlending : THREE.NormalBlending,
    });

    const maxConnections = 64;
    const linePositions = new Float32Array(maxConnections * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
    lineMesh.visible = particleCount > 0;
    scene.add(lineMesh);

    const syncConnections = () => {
      if (particleCount === 0) return;
      const posArr = geometry.getAttribute('position').array as Float32Array;
      const lineArr = lineGeometry.getAttribute('position').array as Float32Array;
      let lineIndex = 0;

      for (let i = 0; i < particleCount && lineIndex < maxConnections; i++) {
        for (let j = i + 1; j < particleCount && lineIndex < maxConnections; j++) {
          const dx = posArr[i * 3] - posArr[j * 3];
          const dy = posArr[i * 3 + 1] - posArr[j * 3 + 1];
          const dz = posArr[i * 3 + 2] - posArr[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < 360) {
            lineArr[lineIndex * 6] = posArr[i * 3];
            lineArr[lineIndex * 6 + 1] = posArr[i * 3 + 1];
            lineArr[lineIndex * 6 + 2] = posArr[i * 3 + 2];
            lineArr[lineIndex * 6 + 3] = posArr[j * 3];
            lineArr[lineIndex * 6 + 4] = posArr[j * 3 + 1];
            lineArr[lineIndex * 6 + 5] = posArr[j * 3 + 2];
            lineIndex++;
          }
        }
      }
      lineGeometry.setDrawRange(0, lineIndex * 2);
      lineGeometry.getAttribute('position').needsUpdate = true;
    };

    const applyThemeToMaterials = (dark: boolean) => {
      const variant = themeVariantRef.current;
      const tColors = getHeroCanvasColors(variant, dark);
      const isThemedVariant =
        variant === 'aurora' ||
        variant === 'cosmic-blue' ||
        variant === 'midnight' ||
        variant === 'monochrome';

      pMaterial.color.setHex(tColors.pointHex);
      pMaterial.opacity = (dark ? 0.85 : 0.72) * Math.max(0.25, particleScale);
      pMaterial.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      pMaterial.needsUpdate = true;
      lineMaterial.color.setHex(tColors.lineHex);
      lineMaterial.opacity = (dark ? 0.2 : 0.16) * Math.max(0.25, particleScale);
      lineMaterial.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
      lineMaterial.needsUpdate = true;

      shaderUniforms.uPrimaryColor.value.set(
        isThemedVariant ? tColors.primary : primaryColorRef.current || tColors.primary
      );
      shaderUniforms.uSecondaryColor.value.set(
        isThemedVariant ? tColors.secondary : secondaryColorRef.current || tColors.secondary
      );
      shaderUniforms.uAccentColor.value.set(
        isThemedVariant ? tColors.accent : accentColorRef.current || tColors.accent
      );
      const fade = coreBase.fade;
      shaderUniforms.uOpacity.value = (dark ? 0.44 : 0.28) * fade;

      const mode = bgModeRef.current;
      const backdropWeights = getShaderBackdropWeightsForPreset(presetIdRef.current, mode);
      backdropUniforms.uPrimaryColor.value.copy(shaderUniforms.uPrimaryColor.value);
      backdropUniforms.uSecondaryColor.value.copy(shaderUniforms.uSecondaryColor.value);
      backdropUniforms.uAccentColor.value.copy(shaderUniforms.uAccentColor.value);
      backdropUniforms.uFluidStrength.value = isSoftwareGl
        ? backdropWeights.fluidStrength * 0.65
        : backdropWeights.fluidStrength;
      backdropUniforms.uWarpScale.value = backdropWeights.warpScale;
      backdropUniforms.uDarkMode.value = dark ? 1.0 : 0.0;
      backdropMesh.visible = backdropWeights.fluidStrength > 0.01;

      cageMat.color.set(
        mode === 'holographic'
          ? '#c084fc'
          : isThemedVariant
            ? tColors.secondary
            : secondaryColorRef.current || tColors.secondary
      );
      cageMat.opacity = (dark ? 0.2 : 0.14) * fade;
      ringMatA.color.setHex(mode === 'holographic' ? 0xc084fc : tColors.ringA);
      ringMatB.color.setHex(mode === 'holographic' ? 0x38bdf8 : tColors.ringB);
      haloMat.color.setHex(mode === 'holographic' ? 0xc084fc : tColors.halo);
      haloMat.opacity = (dark ? 0.11 : 0.07) * fade;
      rimLight.color.setHex(mode === 'holographic' ? 0xc084fc : tColors.rim);
      orbitalMat.emissive.setHex(mode === 'holographic' ? 0xa855f7 : tColors.emissive);
      ribbonMat.color.set(
        isThemedVariant ? tColors.accent : accentColorRef.current || tColors.accent
      );
      ribbonMat.emissive.set(
        isThemedVariant ? tColors.secondary : secondaryColorRef.current || tColors.secondary
      );
      ringMatA.opacity = (dark ? 0.38 : 0.22) * fade;
      ringMatB.opacity = (dark ? 0.28 : 0.16) * fade;

      floorGrid.mesh.visible =
        showGridRef.current &&
        (mode === 'grid' ||
          mode === 'cosmic' ||
          mode === 'holographic' ||
          mode === 'crystal' ||
          mode === 'obsidian');
      floorGrid.uniforms.uDarkMode.value = dark ? 1.0 : 0.0;
      floorGrid.uniforms.uPrimaryColor.value.copy(shaderUniforms.uPrimaryColor.value);
      floorGrid.uniforms.uSecondaryColor.value.copy(shaderUniforms.uSecondaryColor.value);
      floorGrid.uniforms.uAccentColor.value.copy(shaderUniforms.uAccentColor.value);
      floorGrid.uniforms.uOpacity.value =
        mode === 'grid'
          ? dark
            ? 0.44
            : 0.24
          : mode === 'holographic'
            ? dark
              ? 0.2
              : 0.12
            : dark
              ? 0.24
              : 0.13;
    };

    applyThemeToMaterials(isDarkRef.current);
    syncConnections();

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    let pointerEnergy = 0;

    let cachedHostRect = host.getBoundingClientRect();
    let hostRectDirty = false;
    let resizeRaf = 0;

    const handlePointerMove = (e: MouseEvent) => {
      if (hostRectDirty) {
        cachedHostRect = host.getBoundingClientRect();
        hostRectDirty = false;
      }
      if (cachedHostRect.width <= 0 || cachedHostRect.height <= 0) return;
      const x = ((e.clientX - cachedHostRect.left) / cachedHostRect.width) * 2 - 1;
      const y = -(((e.clientY - cachedHostRect.top) / cachedHostRect.height) * 2 - 1);
      const nextTargetX = Math.max(-1, Math.min(1, x)) * 12;
      const nextTargetY = Math.max(-1, Math.min(1, y)) * 8;
      const delta = Math.hypot(nextTargetX - targetX, nextTargetY - targetY);
      pointerEnergy = Math.min(1, pointerEnergy + delta * 0.09);
      targetX = nextTargetX;
      targetY = nextTargetY;
    };
    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave, { passive: true });

    const runResize = () => {
      resizeRaf = 0;
      if (!host || !renderer) return;
      cachedHostRect = host.getBoundingClientRect();
      const nextW = Math.max(320, host.clientWidth || window.innerWidth);
      const nextH = Math.max(320, host.clientHeight || 640);
      coreBase = getCoreBase(nextW);
      coreGroup.position.set(coreBase.x, coreBase.y, -6);
      coreGroup.scale.setScalar(coreBase.scale);
      applyThemeToMaterials(isDarkRef.current);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      const nextBackdropSize = computeBackdropSize(nextW / nextH);
      backdropMesh.scale.set(nextBackdropSize.w, nextBackdropSize.h, 1);
      backdropUniforms.uResolution.value.set(nextW, nextH);
      renderer.setSize(nextW, nextH);
      renderer.render(scene, camera);
    };
    const handleResize = () => {
      if (!resizeRaf) {
        resizeRaf = requestAnimationFrame(runResize);
      }
    };
    window.addEventListener('resize', handleResize, { passive: true });

    let disposed = false;
    let rafId = 0;
    let syncTimer: number | null = null;
    let lastDarkState = isDarkRef.current;
    let lastVariantState = themeVariantRef.current;
    let lastBgMode = bgModeRef.current;
    let lastPresetId = presetIdRef.current;
    let lastGridVis = showGridRef.current;
    let isInView = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let loopScheduled = false;
    let frameCounter = 0;
    let smoothScrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    scrollYRef.current = smoothScrollY;

    let isScrolling = false;
    let scrollIdleTimer: number | null = null;
    const handleScroll = () => {
      scrollYRef.current = window.scrollY || 0;
      hostRectDirty = true;
      isScrolling = true;
      if (scrollIdleTimer !== null) {
        window.clearTimeout(scrollIdleTimer);
      }
      scrollIdleTimer = window.setTimeout(() => {
        scrollIdleTimer = null;
        isScrolling = false;
        resumeAnimationIfNeeded();
      }, 120);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });

    let directorCamX = 0;
    let directorCamY = 0;
    let directorMorph = 0.2;
    let directorPulse = 0.15;
    let directorSpeed = 1.0;
    let directorHelixScale = 1.0;
    const _targetRimColor = new THREE.Color('#22d3ee');

    const handleSectionChange = (event: Event) => {
      const custom = event as CustomEvent<{ sectionId?: string }>;
      const nextId = custom.detail?.sectionId;
      if (!nextId) return;
      activeSectionRef.current = nextId;
      const target = getSceneDirectorTarget(nextId, bgModeRef.current);
      setSceneDirectorState((prev) => (prev === target.state ? prev : target.state));
    };
    window.addEventListener('nexus:section-change', handleSectionChange as EventListener);

    const isGl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
    const afterDraw = (onReady: () => void) => {
      if (disposed || !isInView || !isTabVisible) {
        loopScheduled = false;
        return;
      }
      loopScheduled = true;
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(onReady);
        return;
      }
      if (isGl2 && gl) {
        const gl2 = gl as WebGL2RenderingContext;
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gl2.flush();
          const poll = () => {
            if (disposed || !isInView || !isTabVisible) {
              gl2.deleteSync(fence);
              loopScheduled = false;
              return;
            }
            const status = gl2.clientWaitSync(fence, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              syncTimer = window.setTimeout(poll, 4);
              return;
            }
            gl2.deleteSync(fence);
            syncTimer = window.setTimeout(() => {
              if (!disposed && isInView && isTabVisible) {
                rafId = requestAnimationFrame(onReady);
              } else {
                loopScheduled = false;
              }
            }, 80);
          };
          syncTimer = window.setTimeout(poll, 5);
          return;
        }
      }
      rafId = requestAnimationFrame(() => {
        if (!disposed && isInView && isTabVisible) {
          rafId = requestAnimationFrame(onReady);
        } else {
          loopScheduled = false;
        }
      });
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      loopScheduled = false;
      if (rafId) cancelAnimationFrame(rafId);
    };

    const handleContextRestored = () => {
      if (!disposed) {
        renderer?.render(scene, camera);
      }
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);
    setWebglStatus('ready');

    const stepFrame = () => {
      loopScheduled = false;
      if (disposed || !renderer || !isInView || !isTabVisible) return;
      if (isScrolling && isWeakDevice) return;

      const darkActive = isDarkRef.current;
      const variantActive = themeVariantRef.current;
      const modeBg = bgModeRef.current;
      const presetActive = presetIdRef.current;
      const gridVis = showGridRef.current;
      if (
        darkActive !== lastDarkState ||
        variantActive !== lastVariantState ||
        modeBg !== lastBgMode ||
        presetActive !== lastPresetId ||
        gridVis !== lastGridVis
      ) {
        lastDarkState = darkActive;
        lastVariantState = variantActive;
        lastBgMode = modeBg;
        lastPresetId = presetActive;
        lastGridVis = gridVis;
        applyThemeToMaterials(darkActive);
      }

      const mode = intensityRef.current;
      if (mode === 'off') {
        return;
      }

      if (mode === 'minimal') {
        renderer.render(scene, camera);
        return;
      }

      const directorTarget = getSceneDirectorTarget(activeSectionRef.current, modeBg);
      directorCamX = lerpSceneScalar(directorCamX, directorTarget.cameraXOffset, 0.04);
      directorCamY = lerpSceneScalar(directorCamY, directorTarget.cameraYOffset, 0.04);
      directorMorph = lerpSceneScalar(directorMorph, directorTarget.morphWeight, 0.045);
      directorPulse = lerpSceneScalar(directorPulse, directorTarget.shaderPulseBoost, 0.05);
      directorSpeed = lerpSceneScalar(directorSpeed, directorTarget.rotationSpeedScale, 0.045);
      directorHelixScale = lerpSceneScalar(directorHelixScale, directorTarget.helixOpacityScale, 0.05);
      if (
        variantActive !== 'aurora' &&
        variantActive !== 'cosmic-blue' &&
        variantActive !== 'midnight' &&
        variantActive !== 'monochrome'
      ) {
        _targetRimColor.set(darkActive ? directorTarget.rimHexDark : directorTarget.rimHexLight);
        rimLight.color.lerp(_targetRimColor, 0.045);
      }

      const speedScale = (mode === 'balanced' ? 0.45 : 1.0) * directorSpeed;
      const backdropWeights = getShaderBackdropWeightsForPreset(presetIdRef.current, modeBg);
      shaderUniforms.uTime.value += 0.02 * speedScale;
      shaderUniforms.uSceneMorph.value = directorMorph;
      shaderUniforms.uScenePulse.value = directorPulse;
      backdropUniforms.uTime.value += 0.02 * speedScale * Math.max(0.25, backdropWeights.driftSpeed);
      const elapsed = shaderUniforms.uTime.value;

      mouseX += (targetX - mouseX) * 0.065;
      mouseY += (targetY - mouseY) * 0.065;
      pointerEnergy *= 0.94;
      shaderUniforms.uPointerGlow.value = pointerEnergy;
      backdropUniforms.uPointer.value.set(mouseX / 12, mouseY / 8);

      const liveVelocity = scrollFxRef.current ? readLiveScrollVelocity() : 0;
      floorGrid.uniforms.uTime.value = elapsed;
      floorGrid.uniforms.uScrollVelocity.value = liveVelocity;
      floorGrid.uniforms.uPointer.value.set(mouseX / 12, mouseY / 8);

      const useScrollFx = scrollFxRef.current;
      smoothScrollY += (scrollYRef.current - smoothScrollY) * 0.08;
      const scrollRatio = useScrollFx ? Math.min(1, Math.max(0, smoothScrollY / 900)) : 0;

      camera.position.x = mouseX * 0.38 + directorCamX * 0.32;
      camera.position.y = -scrollRatio * 12 + mouseY * 0.3 + directorCamY * 0.35;
      camera.lookAt(mouseX * 0.08, -scrollRatio * 3.5, 0);

      keyLight.position.set(24 + mouseX * 1.1, 32 + mouseY * 0.9, 42);
      rimLight.intensity = 0.9 + pointerEnergy * 0.55 + directorPulse * 0.28;

      coreGroup.rotation.y += (0.004 + pointerEnergy * 0.0035) * speedScale;
      coreGroup.rotation.x = mouseY * 0.024;
      coreGroup.rotation.z = scrollRatio * 0.22 - mouseX * 0.012;
      coreGroup.position.x = coreBase.x + mouseX * 0.22;
      coreGroup.position.y = coreBase.y - scrollRatio * 3.5 + mouseY * 0.18;
      ringMeshA.rotation.z += (0.0055 + pointerEnergy * 0.004) * speedScale;
      ringMeshB.rotation.y -= (0.0042 + pointerEnergy * 0.003) * speedScale;
      ribbonMesh.rotation.y += (0.0062 + pointerEnergy * 0.0045) * speedScale;
      ribbonMesh.rotation.x = Math.sin(elapsed * 0.45) * 0.26;
      ribbonMat.opacity = Math.min(
        0.58,
        (scenePreset === 'nexus_helix' ? 0.38 : 0.22) * directorHelixScale * coreBase.fade
      );
      cageMesh.rotation.y -= 0.0025 * speedScale;
      cageMesh.rotation.x = mouseY * 0.018;
      haloMesh.rotation.z += 0.003 * speedScale;
      haloMat.opacity = ((darkActive ? 0.11 : 0.07) + pointerEnergy * 0.08 + directorPulse * 0.03) * coreBase.fade;

      updateOrbitalInstances(elapsed);

      if (particleCount > 0) {
        particles.rotation.y += 0.0012 * speedScale;
        particles.rotation.x = mouseY * 0.018;
        particles.rotation.z = mouseX * 0.008;
        lineMesh.rotation.copy(particles.rotation);

        const posAttr = geometry.getAttribute('position') as THREE.BufferAttribute;
        const posArr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          posArr[i * 3] += velocities[i].x * speedScale;
          posArr[i * 3 + 1] += velocities[i].y * speedScale;
          posArr[i * 3 + 2] += velocities[i].z * speedScale;

          if (Math.abs(posArr[i * 3]) > 64) velocities[i].x *= -1;
          if (Math.abs(posArr[i * 3 + 1]) > 42) velocities[i].y *= -1;
          if (Math.abs(posArr[i * 3 + 2]) > 32) velocities[i].z *= -1;
        }
        posAttr.needsUpdate = true;
        frameCounter += 1;
        if (!isScrolling && frameCounter % 2 === 0) {
          syncConnections();
        }
      }

      renderer.render(scene, camera);
      afterDraw(stepFrame);
    };

    const resumeAnimationIfNeeded = () => {
      if (
        !disposed &&
        isInView &&
        isTabVisible &&
        !loopScheduled &&
        intensityRef.current !== 'off' &&
        intensityRef.current !== 'minimal'
      ) {
        afterDraw(stepFrame);
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isInView = entry.isIntersecting;
              if (isInView) {
                resumeAnimationIfNeeded();
              }
            },
            { threshold: 0.05 }
          )
        : null;
    if (observer) {
      observer.observe(host);
    }

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) {
        resumeAnimationIfNeeded();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (effectiveAnimationIntensity !== 'minimal') {
      afterDraw(stepFrame);
    }

    return () => {
      disposed = true;
      if (observer) observer.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('nexus:section-change', handleSectionChange as EventListener);
      if (rafId) cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      if (syncTimer !== null) window.clearTimeout(syncTimer);
      if (scrollIdleTimer !== null) window.clearTimeout(scrollIdleTimer);
      window.removeEventListener('mousemove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);

      coreGeo.dispose();
      coreShaderMat.dispose();
      backdropGeo.dispose();
      backdropMat.dispose();
      cageGeo.dispose();
      cageMat.dispose();
      ringGeoA.dispose();
      ringMatA.dispose();
      ringGeoB.dispose();
      ringMatB.dispose();
      haloGeo.dispose();
      haloMat.dispose();
      axisGeo.dispose();
      axisMat.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      orbitalGeo.dispose();
      orbitalMat.dispose();
      orbitalInstances.dispose();
      geometry.dispose();
      particleTexture?.dispose();
      pMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      floorGrid.dispose();
      envTarget?.dispose();

      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        renderer.dispose();
        if (host.contains(renderer.domElement)) {
          host.removeChild(renderer.domElement);
        }
      }
    };
  }, [
    effectiveAnimationIntensity,
    effectiveDesignSettings.effectiveBackgroundMode,
    effectiveDesignSettings.highContrastMode,
    scenePreset,
    particleScale,
  ]);

  const qualityLabel =
    webglStatus === 'static'
      ? 'static'
      : effectiveAnimationIntensity === 'full'
        ? 'high'
        : effectiveAnimationIntensity === 'balanced'
          ? 'balanced'
          : 'low-power';

  return (
    <div
      data-testid="hero-three-canvas"
      data-three-ready={webglStatus}
      data-three-preset={scenePreset}
      data-three-scene-state={sceneDirectorState}
      data-three-quality={qualityLabel}
      className="absolute inset-0 pointer-events-none overflow-hidden z-0 opacity-75"
      aria-hidden="true"
    >
      {webglStatus === 'static' ? (
        <div
          className="w-full h-full"
          style={{
            background:
              themeVariant === 'aurora'
                ? 'radial-gradient(circle at 75% 40%, rgba(20,184,166,0.22), transparent 52%), radial-gradient(circle at 25% 25%, rgba(52,211,153,0.14), transparent 45%)'
                : themeVariant === 'cosmic-blue'
                  ? 'radial-gradient(circle at 75% 40%, rgba(14,165,233,0.24), transparent 52%), radial-gradient(circle at 25% 25%, rgba(56,189,248,0.16), transparent 45%)'
                  : themeVariant === 'midnight'
                    ? 'radial-gradient(circle at 75% 40%, rgba(59,130,246,0.20), transparent 52%), radial-gradient(circle at 25% 25%, rgba(125,211,252,0.12), transparent 45%)'
                    : themeVariant === 'monochrome'
                      ? 'radial-gradient(circle at 75% 40%, rgba(212,212,216,0.14), transparent 52%), radial-gradient(circle at 25% 25%, rgba(161,161,170,0.08), transparent 45%)'
                      : isDark
                        ? 'radial-gradient(circle at 75% 40%, rgba(79,70,229,0.22), transparent 52%), radial-gradient(circle at 25% 25%, rgba(6,182,212,0.14), transparent 45%)'
                        : 'radial-gradient(circle at 75% 40%, rgba(79,70,229,0.12), transparent 52%), radial-gradient(circle at 25% 25%, rgba(14,116,144,0.10), transparent 45%)',
          }}
        />
      ) : null}
      <div ref={hostRef} className="w-full h-full" />
    </div>
  );
};
