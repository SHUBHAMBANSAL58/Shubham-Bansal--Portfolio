import * as THREE from 'three';

const FLOOR_GRID_VERTEX_SHADER = `
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

/**
 * Custom GLSL perspective floor-grid shader (derivative-free for WebGL1/2 and
 * software-GL compatibility without OES_standard_derivatives).
 *
 * Features:
 * - Dual-scale major & minor architectural coordinate grid lines
 * - Smooth forward scroll drift + subtle scroll-velocity wave boost
 * - Traveling radial energy pulse emanating from the centerpiece horizon
 * - Pointer-linked illumination halo on the floor plane
 * - Seamless radial edge fade with theme-aware dark/light blending
 */
const FLOOR_GRID_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uScrollVelocity;
  uniform float uOpacity;
  uniform float uDarkMode;
  uniform vec2 uPointer;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;

  varying vec3 vWorldPos;
  varying vec2 vUv;

  float gridAxis(float coord, float spacing, float thickness) {
    float g = abs(fract(coord / spacing - 0.5) - 0.5) * spacing;
    return 1.0 - smoothstep(thickness * 0.45, thickness * 1.45, g);
  }

  void main() {
    vec2 centered = (vUv - 0.5) * 2.0;
    float radialDist = length(centered);

    // Early soft horizon mask so plane boundaries are never visible
    float edgeFade = 1.0 - smoothstep(0.18, 0.96, radialDist);
    if (edgeFade <= 0.002) {
      discard;
    }

    // Distance-aware line thickness prevents aliasing shimmer without fwidth()
    float minorThick = 0.09 + radialDist * 0.14;
    float majorThick = 0.14 + radialDist * 0.22;

    float travelZ = vWorldPos.z + uTime * 2.8;
    float minorX = gridAxis(vWorldPos.x, 4.5, minorThick);
    float minorZ = gridAxis(travelZ, 4.5, minorThick);
    float minorLine = max(minorX, minorZ);

    float majorX = gridAxis(vWorldPos.x, 18.0, majorThick);
    float majorZ = gridAxis(travelZ, 18.0, majorThick);
    float majorLine = max(majorX, majorZ);

    // Intersection crosshair highlights for precision technical depth
    float crossNode = minorX * minorZ;
    float majorNode = majorX * majorZ;

    // Traveling concentric pulse wave amplified gently by scroll velocity
    float wavePhase = fract(radialDist * 1.35 - uTime * 0.16);
    float pulseWave = exp(-pow((wavePhase - 0.5) * 8.5, 2.0));
    float energyBoost = clamp(0.45 + abs(uScrollVelocity) * 0.85, 0.45, 1.85);

    // Subtle pointer spotlight projected onto the horizon plane
    vec2 pointerTarget = vec2(uPointer.x * 26.0, -uPointer.y * 18.0 - 12.0);
    float ptrDist = length(vWorldPos.xz - pointerTarget);
    float ptrGlow = exp(-ptrDist * ptrDist * 0.0022);

    vec3 baseLineColor = mix(uPrimaryColor, uSecondaryColor, clamp(vUv.y, 0.0, 1.0));
    vec3 accentGlow = mix(uSecondaryColor, uAccentColor, 0.5 + 0.5 * sin(uTime * 0.8));

    vec3 color = baseLineColor * (minorLine * 0.42 + majorLine * 0.82);
    color += uAccentColor * (crossNode * 0.28 + majorNode * 0.65);
    color += accentGlow * (minorLine * 0.28 + majorLine * 0.6) * pulseWave * energyBoost;
    color += uAccentColor * ptrGlow * (minorLine * 0.35 + majorLine * 0.45);

    float lightModeSoftener = mix(0.76, 1.0, uDarkMode);
    float patternMask = clamp(
      minorLine * 0.34 +
      majorLine * 0.62 +
      majorNode * 0.35 +
      pulseWave * (minorLine + majorLine) * 0.32 * energyBoost +
      ptrGlow * 0.06,
      0.0,
      1.0
    );

    float alpha = patternMask * edgeFade * uOpacity * lightModeSoftener;
    if (alpha <= 0.003) {
      discard;
    }

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 0.85));
  }
`;

export interface FloorGridUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uScrollVelocity: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
  uDarkMode: THREE.IUniform<number>;
  uPointer: THREE.IUniform<THREE.Vector2>;
  uPrimaryColor: THREE.IUniform<THREE.Color>;
  uSecondaryColor: THREE.IUniform<THREE.Color>;
  uAccentColor: THREE.IUniform<THREE.Color>;
}

export interface FloorGridHandle {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  geometry: THREE.PlaneGeometry;
  material: THREE.ShaderMaterial;
  uniforms: FloorGridUniforms;
  dispose: () => void;
}

export function createFloorGridShader(): FloorGridHandle {
  const geometry = new THREE.PlaneGeometry(210, 175, 1, 1);
  const uniforms: FloorGridUniforms = {
    uTime: { value: 0 },
    uScrollVelocity: { value: 0 },
    uOpacity: { value: 0.22 },
    uDarkMode: { value: 1.0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uPrimaryColor: { value: new THREE.Color('#4f46e5') },
    uSecondaryColor: { value: new THREE.Color('#22d3ee') },
    uAccentColor: { value: new THREE.Color('#818cf8') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FLOOR_GRID_VERTEX_SHADER,
    fragmentShader: FLOOR_GRID_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2 + 0.06;
  mesh.position.set(0, -28.5, -14);
  mesh.renderOrder = -1;

  return {
    mesh,
    geometry,
    material,
    uniforms,
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}
