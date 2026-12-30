import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useTheme } from '../context/ThemeContext';
import { useCmsPortfolio } from '../context/CmsContext';
import { playProjectCardClickSound } from '../utils/soundEffects';
import {
  clampOmegaPulse,
  getPresetSculptureSpec,
  resolveOmegaCoreMotion,
  resolveOmegaCorePalette,
} from '../utils/omegaCoreConfig';

// Pre-allocated scratchpads to avoid GC allocations inside the frame loop
const _dummy = new THREE.Object3D();
const _tempColor = new THREE.Color();

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(renderer);
  } catch {
    return false;
  }
}

const OMEGA_CORE_VERTEX = `
  uniform float uTime;
  uniform float uAmplitude;
  uniform float uMorphMode;
  uniform float uHover;
  uniform float uPulse;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vDisp;

  float harmonicWave(vec3 p) {
    float wA = sin(p.x * 1.9 + uTime * 1.05) * cos(p.y * 1.8 - uTime * 0.85) * sin(p.z * 2.0 + uTime * 0.95);
    float wB = sin(length(p.xy) * 2.8 - uTime * 1.35) * 0.42;
    float swirl = sin(atan(p.y, p.x) * 3.0 + p.z * 2.2 - uTime * 1.15) * 0.34;
    return mix(wA, wA * 0.52 + wB + swirl, clamp(uMorphMode, 0.0, 1.0));
  }

  void main() {
    vLocalPos = position;
    float dynamicAmp = uAmplitude * (1.0 + uHover * 0.25 + uPulse * 0.65);
    float disp = harmonicWave(position) * dynamicAmp;
    vDisp = disp;
    vec3 displaced = position + normal * (disp + uPulse * 0.08 * sin(position.y * 4.5 - uTime * 6.0));
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const OMEGA_CORE_FRAGMENT = `
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uHover;
  uniform float uPulse;
  uniform float uIsDark;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vDisp;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndv = max(dot(N, V), 0.0);
    float fresnel = pow(1.0 - ndv, 2.35);
    float fresnelEdge = pow(1.0 - ndv, 4.2);

    float auroraBand = 0.5 + 0.5 * sin(vLocalPos.x * 2.2 + vLocalPos.y * 2.6 - uTime * 1.45);
    float fineScan = 0.5 + 0.5 * sin(vLocalPos.y * 5.2 - uTime * 2.1);
    float shimmer = 0.5 + 0.5 * sin(vLocalPos.z * 3.1 + vLocalPos.x * 2.4 + uTime * 1.2);

    float blendT = clamp(0.32 + vDisp * 1.3 + auroraBand * 0.28 + fresnel * 0.35, 0.0, 1.0);
    vec3 body = mix(uPrimary, uSecondary, blendT);
    body = mix(body, uAccent, fresnel * (0.36 + shimmer * 0.28 + uHover * 0.2) * (0.65 + fineScan * 0.35));

    float energyBoost = 0.52 + uHover * 0.28 + uPulse * 0.85;
    vec3 rim = mix(uSecondary, uAccent, shimmer * 0.55) * fresnel * energyBoost;
    vec3 chromaEdge = vec3(
      uAccent.r * fresnelEdge,
      uSecondary.g * fresnel,
      uPrimary.b * pow(1.0 - ndv, 1.5)
    ) * (uIsDark > 0.5 ? 0.65 : 0.25) * (1.0 + uPulse * 0.8);

    // Subtle specular lobe without harsh neon clipping
    vec3 L = normalize(vec3(0.65, 0.85, 0.9));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0) * (uIsDark > 0.5 ? 0.6 : 0.42);

    vec3 finalColor = body + rim + chromaEdge + vec3(spec);
    float alpha = clamp(uOpacity + fresnel * (0.38 + uPulse * 0.2), 0.28, 0.96);
    gl_FragColor = vec4(finalColor, alpha);
  }
`;

const RIBBON_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIBBON_FRAGMENT = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uTime;
  uniform float uPulse;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float wave = 0.5 + 0.5 * sin(vUv.x * 18.84955 - uTime * 2.2);
    float energyPulse = smoothstep(0.55, 0.98, sin(vUv.x * 12.56637 - uTime * 3.1));
    vec3 col = mix(uColorA, uColorB, wave);
    col += vec3(0.28, 0.36, 0.45) * energyPulse * (0.4 + uPulse * 0.9);
    float alpha = clamp(uOpacity * (0.55 + energyPulse * 0.45) + uPulse * 0.22, 0.15, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

const PARTICLE_VERTEX = `
  attribute float aScale;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPulse;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vColor = aColor;
    vec3 p = position;
    float drift = sin(uTime * 0.55 + aScale * 14.0) * 0.08;
    p.y += drift;
    p *= 1.0 + uPulse * 0.06;
    vTwinkle = 0.62 + 0.38 * sin(uTime * 1.4 + aScale * 19.0);
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp((aScale * 20.0 * uPixelRatio) / max(-mvPos.z, 1.0), 1.5, 9.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PARTICLE_FRAGMENT = `
  varying vec3 vColor;
  varying float vTwinkle;
  uniform float uOpacity;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.08, d);
    gl_FragColor = vec4(vColor, soft * vTwinkle * uOpacity);
  }
`;

interface OmegaCoreCanvasProps {
  className?: string;
}

const OmegaCoreFallback: React.FC<{ label: string; reason: string }> = ({
  label,
  reason,
}) => (
  <div
    data-testid="omega-core-fallback"
    className="w-full h-full flex items-center justify-center relative overflow-hidden"
    style={{
      background:
        'radial-gradient(circle at 50% 45%, var(--glow-orb-1), var(--bg-card-elevated) 58%, var(--bg-canvas) 100%)',
    }}
  >
    <div className="relative w-56 h-56 flex items-center justify-center">
      {/* Outer calibrated ring */}
      <div
        className="absolute inset-0 rounded-full border border-dashed omega-orbit-slow"
        style={{ borderColor: 'var(--border-accent)' }}
      />
      {/* Tilted orbital ellipse 1 */}
      <div
        className="absolute inset-4 rounded-full border-2 omega-orbit-reverse"
        style={{
          borderColor: 'var(--brand-grad-to)',
          opacity: 0.65,
          transform: 'rotateX(64deg) rotateZ(18deg)',
        }}
      />
      {/* Tilted orbital ellipse 2 */}
      <div
        className="absolute inset-6 rounded-full border omega-orbit-slow"
        style={{
          borderColor: 'var(--brand-grad-from)',
          opacity: 0.72,
          transform: 'rotateY(62deg) rotateZ(-26deg)',
        }}
      />
      {/* Central geometric crystal core */}
      <div
        className="w-24 h-24 rounded-2xl rotate-45 flex items-center justify-center omega-pulse-core border shadow-2xl"
        style={{
          background:
            'linear-gradient(135deg, var(--brand-grad-from), var(--brand-grad-via), var(--brand-grad-to))',
          borderColor: 'var(--border-accent)',
        }}
      >
        <div
          className="w-10 h-10 rounded-lg border"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            opacity: 0.35,
            borderColor: '#ffffff',
          }}
        />
      </div>
    </div>
    <span className="sr-only">
      {label} ({reason})
    </span>
  </div>
);

export const OmegaCoreCanvas: React.FC<OmegaCoreCanvasProps> = ({ className = '' }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const { isDark, themeVariant } = useTheme();
  const { effectiveAnimationIntensity, effectiveDesignSettings } = useCmsPortfolio();

  const scenePreset = effectiveDesignSettings.effectiveThreeScenePreset;
  const highContrast = effectiveDesignSettings.highContrastMode;
  const particleScale = effectiveDesignSettings.effectiveParticleIntensity / 100;

  const isDarkRef = useRef(isDark);
  const pulseRef = useRef(0);
  const hoverRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const isVisibleRef = useRef(true);
  const docHiddenRef = useRef(false);

  const [webglStatus, setWebglStatus] = useState<'ready' | 'fallback'>('ready');
  const [fallbackReason, setFallbackReason] = useState<string>('initializing');
  const [pulseCount, setPulseCount] = useState(0);

  const sculptureSpec = useMemo(() => getPresetSculptureSpec(scenePreset), [scenePreset]);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  const shouldFallbackStatic = effectiveAnimationIntensity === 'off' || highContrast;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || shouldFallbackStatic) {
      setWebglStatus('fallback');
      setFallbackReason(highContrast ? 'high-contrast' : 'motion-off');
      return;
    }

    const palette = resolveOmegaCorePalette({
      isDark,
      themeVariant,
      scenePreset,
      animationIntensity: effectiveAnimationIntensity,
      primaryColor: effectiveDesignSettings.primaryColor,
      secondaryColor: effectiveDesignSettings.secondaryColor,
      accentColor: effectiveDesignSettings.accentColor,
      particleScale,
    });

    const motion = resolveOmegaCoreMotion({
      isDark,
      scenePreset,
      animationIntensity: effectiveAnimationIntensity,
      particleScale,
    });

    let width = Math.max(240, host.clientWidth || 440);
    let height = Math.max(240, host.clientHeight || 440);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.12, 6.85);
    camera.lookAt(0, 0.12, 0);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglStatus('fallback');
      setFallbackReason('webgl-unavailable');
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    const isWeakDevice =
      isSoftwareGl ||
      (typeof navigator !== 'undefined' &&
        Boolean(navigator.hardwareConcurrency) &&
        navigator.hardwareConcurrency <= 4) ||
      width < 768;
    const pixelRatio = isWeakDevice ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.1 : 1.06;

    while (host.firstChild) {
      host.removeChild(host.firstChild);
    }
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.setAttribute('aria-hidden', 'true');

    // Procedural Studio Reflection Environment (skipped on software GL to prevent GPU stalls)
    let envTarget: THREE.WebGLRenderTarget | null = null;
    if (!isSoftwareGl) {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    }

    // Three-point calibrated lighting rig
    const ambientLight = new THREE.AmbientLight(0xffffff, palette.ambientBoost);
    const keyLight = new THREE.DirectionalLight(palette.keyLightColor, palette.keyIntensity);
    keyLight.position.set(4.5, 6.0, 5.5);
    const rimLight = new THREE.DirectionalLight(palette.rimLightColor, palette.rimIntensity);
    rimLight.position.set(-5.0, -2.5, 3.2);
    const fillLight = new THREE.PointLight(palette.fillLightColor, palette.fillIntensity, 22);
    fillLight.position.set(0, 3.8, -3.5);
    scene.add(ambientLight, keyLight, rimLight, fillLight);

    // Master Sculpture Group (elevated gently above bottom overlay card)
    const sculpture = new THREE.Group();
    sculpture.position.set(0, 0.46, 0);
    scene.add(sculpture);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // 1. PRIMARY FOCAL SHADER CORE (preset-driven silhouette)
    const coreGeo =
      scenePreset === 'prism_monolith'
        ? track(new THREE.OctahedronGeometry(1.12, 2))
        : scenePreset === 'nexus_helix'
          ? track(new THREE.TorusKnotGeometry(0.84, 0.24, 96, 16, 2, 3))
          : scenePreset === 'neural_lattice'
            ? track(new THREE.IcosahedronGeometry(1.06, 2))
            : track(new THREE.IcosahedronGeometry(1.02, 3));
    if (scenePreset === 'prism_monolith') {
      coreGeo.scale(0.84, 1.24, 0.84);
    }

    const coreUniforms = {
      uTime: { value: 0 },
      uAmplitude: { value: motion.enableDisplacement ? sculptureSpec.displacementAmplitude : 0 },
      uMorphMode: { value: sculptureSpec.morphMode },
      uHover: { value: 0 },
      uPulse: { value: 0 },
      uPrimary: { value: new THREE.Color(palette.corePrimary) },
      uSecondary: { value: new THREE.Color(palette.coreSecondary) },
      uAccent: { value: new THREE.Color(palette.coreAccent) },
      uOpacity: { value: palette.coreOpacity },
      uIsDark: { value: isDark ? 1.0 : 0.0 },
    };

    const coreMat = track(
      new THREE.ShaderMaterial({
        uniforms: coreUniforms,
        vertexShader: OMEGA_CORE_VERTEX,
        fragmentShader: OMEGA_CORE_FRAGMENT,
        transparent: true,
        depthWrite: false,
      })
    );
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sculpture.add(coreMesh);

    // 2. INNER CRYSTALLINE HEART (high-metalness specular PBR core)
    const heartGeo = track(new THREE.OctahedronGeometry(0.46, 0));
    const heartMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.heartColor,
        emissive: palette.heartEmissive,
        emissiveIntensity: isDark ? 0.55 : 0.2,
        metalness: 0.9,
        roughness: 0.16,
      })
    );
    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    sculpture.add(heartMesh);

    // 3. SUSPENDED GEODESIC WIREFRAME LATTICE
    const cageSourceGeo = track(new THREE.IcosahedronGeometry(1.38, 1));
    const cageEdgesGeo = track(new THREE.EdgesGeometry(cageSourceGeo));
    const cageMat = track(
      new THREE.LineBasicMaterial({
        color: palette.wireframeColor,
        transparent: true,
        opacity: isDark ? 0.42 : 0.32,
      })
    );
    const cageLines = new THREE.LineSegments(cageEdgesGeo, cageMat);
    sculpture.add(cageLines);

    // 4. THREE INTERLOCKING MACHINED GIMBAL RINGS (varied roughness & metalness)
    const ringOuterGeo = track(new THREE.TorusGeometry(1.88, 0.028, 16, 128));
    const ringOuterMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.ringOuter,
        metalness: palette.ringMetalnessOuter,
        roughness: palette.ringRoughnessOuter,
        transparent: true,
        opacity: isDark ? 0.9 : 0.85,
      })
    );
    const ringOuter = new THREE.Mesh(ringOuterGeo, ringOuterMat);
    ringOuter.rotation.set(Math.PI * 0.34, Math.PI * 0.12, 0);
    sculpture.add(ringOuter);

    const ringMidGeo = track(new THREE.TorusGeometry(1.62, 0.022, 16, 112));
    const ringMidMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.ringMid,
        metalness: palette.ringMetalnessMid,
        roughness: palette.ringRoughnessMid,
        transparent: true,
        opacity: isDark ? 0.86 : 0.82,
      })
    );
    const ringMid = new THREE.Mesh(ringMidGeo, ringMidMat);
    ringMid.rotation.set(-Math.PI * 0.28, Math.PI * 0.35, 0.2);
    sculpture.add(ringMid);

    const ringInnerGeo = track(new THREE.TorusGeometry(1.36, 0.014, 12, 96));
    const ringInnerMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.ringInner,
        emissive: palette.ringInner,
        emissiveIntensity: isDark ? 0.35 : 0.08,
        metalness: 0.78,
        roughness: 0.22,
        transparent: true,
        opacity: isDark ? 0.82 : 0.72,
      })
    );
    const ringInner = new THREE.Mesh(ringInnerGeo, ringInnerMat);
    ringInner.rotation.set(Math.PI * 0.5, 0.3, Math.PI * 0.22);
    sculpture.add(ringInner);

    // 5. PARAMETRIC LISSAJOUS ENERGY RIBBON
    const ribbonPoints: THREE.Vector3[] = [];
    const ribbonSteps = 96;
    for (let i = 0; i < ribbonSteps; i++) {
      const t = (i / ribbonSteps) * Math.PI * 2;
      ribbonPoints.push(
        new THREE.Vector3(
          Math.sin(t) * 1.56 + Math.cos(2 * t) * 0.16,
          Math.sin(2 * t) * 0.72,
          Math.cos(t) * 1.56 + Math.sin(3 * t) * 0.14
        )
      );
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints, true);
    const ribbonGeo = track(new THREE.TubeGeometry(ribbonCurve, 112, 0.019, 8, true));
    const ribbonUniforms = {
      uColorA: { value: new THREE.Color(palette.ribbonColorA) },
      uColorB: { value: new THREE.Color(palette.ribbonColorB) },
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uOpacity: { value: isDark ? 0.78 : 0.62 },
    };
    const ribbonMat = track(
      new THREE.ShaderMaterial({
        uniforms: ribbonUniforms,
        vertexShader: RIBBON_VERTEX,
        fragmentShader: RIBBON_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
    );
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
    ribbonMesh.rotation.set(0.28, -0.35, 0.12);
    sculpture.add(ribbonMesh);

    // 6. FLOATING CRYSTALLINE PRISM FACETS (6 radially suspended fins)
    const facetGeo = track(new THREE.OctahedronGeometry(0.14, 0));
    facetGeo.scale(0.55, 1.8, 0.42);
    const facetMat = track(
      new THREE.MeshStandardMaterial({
        color: palette.facetColor,
        emissive: palette.coreSecondary,
        emissiveIntensity: isDark ? 0.28 : 0.06,
        metalness: 0.76,
        roughness: 0.2,
        transparent: true,
        opacity: isDark ? 0.76 : 0.68,
      })
    );
    const facetGroup = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const facet = new THREE.Mesh(facetGeo, facetMat);
      facet.position.set(Math.cos(angle) * 1.98, Math.sin(angle * 2) * 0.18, Math.sin(angle) * 1.98);
      facet.rotation.set(0.25, -angle, Math.PI * 0.1);
      facetGroup.add(facet);
    }
    sculpture.add(facetGroup);

    // 7. INSTANCED ORBITAL SATELLITES (per-instance scale & tint variation)
    const satCount = motion.satelliteCount;
    const satGeo = track(new THREE.OctahedronGeometry(0.068, 0));
    const satMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.65,
        roughness: 0.28,
      })
    );
    const satMesh = new THREE.InstancedMesh(satGeo, satMat, satCount);
    const satParams: { radius: number; speed: number; phase: number; tilt: number; scale: number }[] =
      [];
    for (let i = 0; i < satCount; i++) {
      const ratio = i / Math.max(1, satCount);
      const radius = 1.48 + (i % 3) * 0.28;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 4) * 0.06);
      const phase = ratio * Math.PI * 2;
      const tilt = ((i % 5) - 2) * 0.24;
      const scale = 0.85 + ((i * 0.37) % 0.3);
      satParams.push({ radius, speed, phase, tilt, scale });
      _tempColor.set(palette.satelliteColors[i % palette.satelliteColors.length]);
      satMesh.setColorAt(i, _tempColor);
    }
    if (satMesh.instanceColor) {
      satMesh.instanceColor.needsUpdate = true;
    }
    sculpture.add(satMesh);

    // 8. CALIBRATED MERIDIAN TICK RING (instrument aesthetic)
    const tickCount = 48;
    const tickPositions = new Float32Array(tickCount * 6);
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const innerR = i % 4 === 0 ? 2.12 : 2.18;
      const outerR = i % 4 === 0 ? 2.28 : 2.24;
      tickPositions[i * 6] = Math.cos(angle) * innerR;
      tickPositions[i * 6 + 1] = 0;
      tickPositions[i * 6 + 2] = Math.sin(angle) * innerR;
      tickPositions[i * 6 + 3] = Math.cos(angle) * outerR;
      tickPositions[i * 6 + 4] = 0;
      tickPositions[i * 6 + 5] = Math.sin(angle) * outerR;
    }
    const tickGeo = track(new THREE.BufferGeometry());
    tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPositions, 3));
    const tickMat = track(
      new THREE.LineBasicMaterial({
        color: palette.tickColor,
        transparent: true,
        opacity: isDark ? 0.38 : 0.28,
      })
    );
    const tickRing = new THREE.LineSegments(tickGeo, tickMat);
    tickRing.rotation.set(Math.PI * 0.38, 0.14, 0);
    sculpture.add(tickRing);

    // 9. AMBIENT SOFT-EDGE GLSL PARTICLE HALO
    const pCount = motion.particleCount;
    const pPositions = new Float32Array(pCount * 3);
    const pScales = new Float32Array(pCount);
    const pColors = new Float32Array(pCount * 3);
    const cA = new THREE.Color(palette.particleColorA);
    const cB = new THREE.Color(palette.particleColorB);
    const cMix = new THREE.Color();
    for (let i = 0; i < pCount; i++) {
      const u = ((i * 0.61803398875) % 1) * 2 - 1;
      const theta = i * 2.399963229728653;
      const r = 1.65 + ((i * 0.317) % 1.45);
      const root = Math.sqrt(Math.max(0, 1 - u * u));
      pPositions[i * 3] = root * Math.cos(theta) * r;
      pPositions[i * 3 + 1] = u * r * 0.78;
      pPositions[i * 3 + 2] = root * Math.sin(theta) * r;
      pScales[i] = 0.75 + ((i * 0.43) % 1.35);
      cMix.copy(cA).lerp(cB, (i % 7) / 6);
      pColors[i * 3] = cMix.r;
      pColors[i * 3 + 1] = cMix.g;
      pColors[i * 3 + 2] = cMix.b;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('aScale', new THREE.BufferAttribute(pScales, 1));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(pColors, 3));
    const pUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uPulse: { value: 0 },
      uOpacity: { value: isDark ? 0.78 : 0.56 },
    };
    const pMat = track(
      new THREE.ShaderMaterial({
        uniforms: pUniforms,
        vertexShader: PARTICLE_VERTEX,
        fragmentShader: PARTICLE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
    );
    const particles = new THREE.Points(pGeo, pMat);
    sculpture.add(particles);

    // 10. INTERACTIVE PULSE SHOCKWAVE RING (expands smoothly on click)
    const shockGeo = track(new THREE.TorusGeometry(1.1, 0.018, 10, 84));
    const shockMat = track(
      new THREE.MeshBasicMaterial({
        color: palette.coreAccent,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
    );
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    shockRing.rotation.set(Math.PI * 0.25, 0.1, 0);
    sculpture.add(shockRing);

    const updateSatellites = (t: number) => {
      for (let i = 0; i < satParams.length; i++) {
        const s = satParams[i];
        const ang = s.phase + t * s.speed;
        const x = Math.cos(ang) * s.radius;
        const z = Math.sin(ang) * s.radius;
        const y = Math.sin(ang * 1.4 + s.tilt * 3.0) * s.radius * Math.sin(s.tilt);
        _dummy.position.set(x, y, z);
        _dummy.rotation.set(t * 0.7 + i, t * 0.5, 0);
        _dummy.scale.setScalar(s.scale * (1 + pulseRef.current * 0.28));
        _dummy.updateMatrix();
        satMesh.setMatrixAt(i, _dummy.matrix);
      }
      satMesh.instanceMatrix.needsUpdate = true;
    };

    // Initial compile & synchronous frame so first paint is never empty
    updateSatellites(0);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    renderer.render(scene, camera);
    setWebglStatus('ready');

    let disposed = false;
    let rafId = 0;
    let syncTimer: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothPtrX = 0;
    let smoothPtrY = 0;
    let smoothHover = 0;
    const isGl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

    const scheduleNextFrame = (cb: (now: number) => void) => {
      if (disposed || !isVisibleRef.current || docHiddenRef.current || !motion.enableDrift) {
        return;
      }
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      if (isGl2 && gl) {
        const gl2 = gl as WebGL2RenderingContext;
        const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gl2.flush();
          const poll = () => {
            if (disposed || !isVisibleRef.current || docHiddenRef.current) {
              gl2.deleteSync(fence);
              return;
            }
            const status = gl2.getSyncParameter(fence, gl2.SYNC_STATUS);
            if (status === gl2.UNSIGNALED) {
              syncTimer = window.setTimeout(poll, 5);
              return;
            }
            gl2.deleteSync(fence);
            syncTimer = window.setTimeout(() => {
              if (!disposed && isVisibleRef.current && !docHiddenRef.current) {
                rafId = requestAnimationFrame(cb);
              }
            }, 80);
          };
          syncTimer = window.setTimeout(poll, 5);
          return;
        }
      }
      syncTimer = window.setTimeout(() => {
        if (!disposed && isVisibleRef.current && !docHiddenRef.current) {
          rafId = requestAnimationFrame(cb);
        }
      }, 80);
    };

    const renderTick = (now: number) => {
      if (disposed || !renderer) return;
      rafId = 0;

      if (!isVisibleRef.current || docHiddenRef.current) {
        return;
      }

      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += rawDt * motion.timeScale;

      pulseRef.current = clampOmegaPulse(pulseRef.current, rawDt);
      smoothHover += (hoverRef.current - smoothHover) * Math.min(1, rawDt * 6);
      smoothPtrX += (pointerTargetRef.current.x - smoothPtrX) * Math.min(1, rawDt * 4.5);
      smoothPtrY += (pointerTargetRef.current.y - smoothPtrY) * Math.min(1, rawDt * 4.5);

      const pulse = pulseRef.current;

      // Shader uniforms
      coreUniforms.uTime.value = elapsed;
      coreUniforms.uHover.value = smoothHover;
      coreUniforms.uPulse.value = pulse;
      ribbonUniforms.uTime.value = elapsed;
      ribbonUniforms.uPulse.value = pulse;
      pUniforms.uTime.value = elapsed;
      pUniforms.uPulse.value = pulse;

      // Coordinated multi-axis kinematics
      coreMesh.rotation.y = elapsed * 0.22;
      coreMesh.rotation.x = Math.sin(elapsed * 0.18) * 0.16;
      heartMesh.rotation.y = -elapsed * 0.42;
      heartMesh.rotation.z = elapsed * 0.28;
      cageLines.rotation.y = -elapsed * 0.11;
      cageLines.rotation.x = elapsed * 0.08;

      ringOuter.rotation.z = elapsed * motion.ringSpeeds[0];
      ringMid.rotation.x = -Math.PI * 0.28 + elapsed * motion.ringSpeeds[1];
      ringInner.rotation.y = 0.3 + elapsed * motion.ringSpeeds[2];

      ribbonMesh.rotation.y = -0.35 + elapsed * 0.16;
      facetGroup.rotation.y = elapsed * 0.14;
      facetGroup.position.y = Math.sin(elapsed * 0.7) * 0.06;
      tickRing.rotation.z = -elapsed * 0.05;
      particles.rotation.y = elapsed * 0.04;

      // Subtle breathing + pointer parallax + click pulse scale & shockwave ring
      const targetScale = 1 + Math.sin(elapsed * 0.9) * 0.018 + pulse * 0.055;
      sculpture.scale.setScalar(targetScale);
      if (pulse > 0.005) {
        const expand = 1.0 + (1.0 - pulse) * 1.45;
        shockRing.scale.setScalar(expand);
        shockRing.rotation.z = elapsed * 0.65;
        shockMat.opacity = pulse * (isDark ? 0.68 : 0.45);
      } else {
        shockMat.opacity = 0;
      }
      if (motion.enablePointerParallax) {
        sculpture.rotation.y = smoothPtrX * 0.36;
        sculpture.rotation.x = smoothPtrY * 0.24;
        camera.position.x = smoothPtrX * 0.28;
        camera.position.y = 0.12 - smoothPtrY * 0.18;
        camera.lookAt(0, 0.12, 0);
      }

      updateSatellites(elapsed);
      renderer.render(scene, camera);

      if (motion.enableDrift) {
        scheduleNextFrame(renderTick);
      }
    };

    const startLoop = () => {
      if (disposed || rafId || syncTimer !== null || !motion.enableDrift) return;
      if (!isVisibleRef.current || docHiddenRef.current) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(renderTick);
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (syncTimer !== null) {
        window.clearTimeout(syncTimer);
        syncTimer = null;
      }
    };

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      stopLoop();
      setWebglStatus('fallback');
      setFallbackReason('context-lost');
    };
    const onContextRestored = () => {
      if (disposed) return;
      setWebglStatus('ready');
      setFallbackReason('');
      startLoop();
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    // Pause when Hero scrolls off-screen (hardware-friendly Intel i5 optimization)
    let intersectionObserver: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisibleRef.current = Boolean(entry?.isIntersecting);
          if (isVisibleRef.current) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.05 }
      );
      intersectionObserver.observe(host);
    }

    const onVisibilityChange = () => {
      docHiddenRef.current = document.hidden;
      if (!document.hidden && isVisibleRef.current) {
        startLoop();
      } else {
        stopLoop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // ResizeObserver for crisp framing across desktop/tablet/mobile
    const handleResize = () => {
      if (disposed || !renderer || !host) return;
      width = Math.max(240, host.clientWidth || 440);
      height = Math.max(240, host.clientHeight || 440);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderer.render(scene, camera);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(host);

    // Kick off gentle animation loop
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      intersectionObserver?.disconnect();
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false);
      }
      for (const item of disposables) {
        item.dispose();
      }
      envTarget?.dispose();
      renderer?.dispose();
      if (renderer && host.contains(renderer.domElement)) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [
    isDark,
    themeVariant,
    scenePreset,
    effectiveAnimationIntensity,
    effectiveDesignSettings.primaryColor,
    effectiveDesignSettings.secondaryColor,
    effectiveDesignSettings.accentColor,
    particleScale,
    shouldFallbackStatic,
    sculptureSpec,
  ]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTargetRef.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const handlePointerLeave = () => {
    hoverRef.current = 0;
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
  };

  const handlePulse = () => {
    pulseRef.current = 1.0;
    setPulseCount((c) => c + 1);
    playProjectCardClickSound();
  };

  return (
    <div
      data-testid="omega-core-stage"
      data-omega-status={webglStatus}
      data-omega-preset={scenePreset}
      data-omega-pulses={pulseCount}
      onPointerEnter={() => {
        hoverRef.current = 1;
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handlePulse}
      className={`relative w-full h-full select-none cursor-pointer overflow-hidden ${
        themeVariant === 'aurora'
          ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(20,184,166,0.22),rgba(6,24,28,0.9)_58%,rgba(3,16,18,0.98)_100%)]'
          : themeVariant === 'cosmic-blue'
            ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(14,165,233,0.24),rgba(6,18,41,0.9)_58%,rgba(3,9,22,0.98)_100%)]'
            : themeVariant === 'midnight'
              ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(59,130,246,0.20),rgba(11,20,38,0.9)_58%,rgba(6,12,24,0.98)_100%)]'
              : themeVariant === 'monochrome'
                ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(212,212,216,0.14),rgba(20,20,24,0.92)_58%,rgba(9,9,11,0.98)_100%)]'
                : isDark
                  ? 'bg-[radial-gradient(circle_at_50%_42%,rgba(99,102,241,0.20),rgba(11,16,34,0.88)_58%,rgba(3,7,18,0.98)_100%)]'
                  : 'bg-[radial-gradient(circle_at_50%_42%,rgba(99,102,241,0.12),rgba(238,242,255,0.86)_58%,rgba(248,250,252,0.98)_100%)]'
      } ${className}`}
    >
      <div ref={hostRef} className="w-full h-full" />

      {webglStatus === 'fallback' && (
        <div className="absolute inset-0">
          <OmegaCoreFallback
            label={sculptureSpec.label}
            reason={fallbackReason}
          />
        </div>
      )}

      {/* Subtle corner studio caption */}
      <div className="absolute top-4 left-4 pointer-events-none">
        <span className="text-[11px] font-mono tracking-wide text-[var(--text-muted)] font-medium">
          {sculptureSpec.label}
        </span>
      </div>
    </div>
  );
};
