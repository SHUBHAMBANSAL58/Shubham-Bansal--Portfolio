import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useTheme } from '../context/ThemeContext';

type ParticleVelocity = { x: number; y: number; z: number };

export const ThreeCanvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderOnceRef = useRef<(() => void) | null>(null);
  const { isDark } = useTheme();
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    isDarkRef.current = isDark;
    renderOnceRef.current?.();
  }, [isDark]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(pointer: fine)');
    const smallScreenQuery = window.matchMedia('(max-width: 640px)');
    let prefersReducedMotion = reducedMotionQuery.matches;
    const lowPowerDevice = smallScreenQuery.matches || (navigator.hardwareConcurrency || 8) <= 4;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      56,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      500
    );
    camera.position.set(0, 0, 82);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !lowPowerDevice,
        powerPreference: 'low-power',
        failIfMajorPerformanceCaveat: false
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPowerDevice ? 1 : 1.35));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);
    } catch {
      // The CSS ambient scene remains as a graceful fallback when WebGL is unavailable.
      return;
    }

    // A restrained particle field keeps the scene atmospheric instead of visually noisy.
    const particleCount = lowPowerDevice ? 34 : 72;
    const positions = new Float32Array(particleCount * 3);
    const velocities: ParticleVelocity[] = [];

    for (let i = 0; i < particleCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 124;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 86;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 58;
      velocities.push({
        x: (Math.random() - 0.5) * 0.075,
        y: (Math.random() - 0.5) * 0.075,
        z: (Math.random() - 0.5) * 0.04
      });
    }

    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: isDarkRef.current ? 0xa5b4fc : 0x6366f1,
      size: lowPowerDevice ? 1.35 : 1.75,
      transparent: true,
      opacity: isDarkRef.current ? 0.72 : 0.48,
      depthWrite: false,
      sizeAttenuation: true
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // Nearby nodes form a living constellation network.
    const maxConnections = lowPowerDevice ? 58 : 132;
    const linePositions = new Float32Array(maxConnections * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: isDarkRef.current ? 0x818cf8 : 0x6366f1,
      transparent: true,
      opacity: isDarkRef.current ? 0.19 : 0.13,
      depthWrite: false
    });
    const lineMesh = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lineMesh);

    // Signature orbital geometry: low-contrast 3D rings and a wireframe core.
    // Positioned to the visual side so it complements, rather than competes with, the copy.
    const orbitalGroup = new THREE.Group();
    orbitalGroup.position.set(29, -1, -13);
    scene.add(orbitalGroup);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: isDarkRef.current ? 0x818cf8 : 0x4f46e5,
      transparent: true,
      opacity: isDarkRef.current ? 0.19 : 0.11,
      wireframe: true,
      depthWrite: false
    });
    const ringAccentMaterial = new THREE.MeshBasicMaterial({
      color: isDarkRef.current ? 0x22d3ee : 0x0891b2,
      transparent: true,
      opacity: isDarkRef.current ? 0.17 : 0.10,
      wireframe: true,
      depthWrite: false
    });

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(20, 0.12, 6, 112),
      ringMaterial
    );
    outerRing.rotation.set(0.75, 0.2, -0.35);
    orbitalGroup.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(14.5, 0.075, 6, 96),
      ringAccentMaterial
    );
    innerRing.rotation.set(1.05, -0.42, 0.28);
    orbitalGroup.add(innerRing);

    const coreGeometry = new THREE.IcosahedronGeometry(5.2, 1);
    const coreMaterial = new THREE.MeshBasicMaterial({
      color: isDarkRef.current ? 0xc4b5fd : 0x6366f1,
      wireframe: true,
      transparent: true,
      opacity: isDarkRef.current ? 0.28 : 0.18,
      depthWrite: false
    });
    const core = new THREE.Mesh(coreGeometry, coreMaterial);
    orbitalGroup.add(core);

    // A few orbiting points add scale and make the geometry feel spatial.
    const satellites = new THREE.Group();
    const satelliteGeometry = new THREE.SphereGeometry(0.42, 10, 10);
    const satelliteMaterial = new THREE.MeshBasicMaterial({
      color: isDarkRef.current ? 0x67e8f9 : 0x0891b2,
      transparent: true,
      opacity: 0.72
    });
    const satelliteAngles = [0.35, 2.45, 4.55];
    satelliteAngles.forEach((angle) => {
      const satellite = new THREE.Mesh(satelliteGeometry, satelliteMaterial);
      satellite.position.set(Math.cos(angle) * 20, Math.sin(angle) * 9, Math.sin(angle * 1.7) * 5);
      satellites.add(satellite);
    });
    orbitalGroup.add(satellites);

    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;
    let animationFrameId: number | null = null;
    let isInViewport = true;
    let isPageVisible = !document.hidden;
    let isContextLost = false;
    let disposed = false;
    let lastDarkState = isDarkRef.current;
    let lastTime = 0;

    const applyThemeToMaterials = (dark: boolean) => {
      particleMaterial.color.setHex(dark ? 0xa5b4fc : 0x6366f1);
      particleMaterial.opacity = dark ? 0.72 : 0.48;
      lineMaterial.color.setHex(dark ? 0x818cf8 : 0x6366f1);
      lineMaterial.opacity = dark ? 0.19 : 0.13;
      ringMaterial.color.setHex(dark ? 0x818cf8 : 0x4f46e5);
      ringMaterial.opacity = dark ? 0.19 : 0.11;
      ringAccentMaterial.color.setHex(dark ? 0x22d3ee : 0x0891b2);
      ringAccentMaterial.opacity = dark ? 0.17 : 0.10;
      coreMaterial.color.setHex(dark ? 0xc4b5fd : 0x6366f1);
      coreMaterial.opacity = dark ? 0.28 : 0.18;
      satelliteMaterial.color.setHex(dark ? 0x67e8f9 : 0x0891b2);
    };

    const updateConnections = () => {
      const pointArray = particleGeometry.getAttribute('position').array as Float32Array;
      const lineArray = lineGeometry.getAttribute('position').array as Float32Array;
      let lineIndex = 0;
      const connectionDistanceSq = lowPowerDevice ? 235 : 285;

      for (let i = 0; i < particleCount && lineIndex < maxConnections; i += 1) {
        for (let j = i + 1; j < particleCount && lineIndex < maxConnections; j += 1) {
          const dx = pointArray[i * 3] - pointArray[j * 3];
          const dy = pointArray[i * 3 + 1] - pointArray[j * 3 + 1];
          const dz = pointArray[i * 3 + 2] - pointArray[j * 3 + 2];

          if (dx * dx + dy * dy + dz * dz < connectionDistanceSq) {
            const offset = lineIndex * 6;
            lineArray[offset] = pointArray[i * 3];
            lineArray[offset + 1] = pointArray[i * 3 + 1];
            lineArray[offset + 2] = pointArray[i * 3 + 2];
            lineArray[offset + 3] = pointArray[j * 3];
            lineArray[offset + 4] = pointArray[j * 3 + 1];
            lineArray[offset + 5] = pointArray[j * 3 + 2];
            lineIndex += 1;
          }
        }
      }

      lineGeometry.setDrawRange(0, lineIndex * 2);
      lineGeometry.attributes.position.needsUpdate = true;
    };

    const renderOnce = () => {
      if (!disposed && !isContextLost) {
        renderer.render(scene, camera);
      }
    };
    renderOnceRef.current = renderOnce;

    const shouldAnimate = () =>
      !disposed &&
      !prefersReducedMotion &&
      isInViewport &&
      isPageVisible &&
      !isContextLost;

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const animate = (time: number) => {
      animationFrameId = null;
      if (!shouldAnimate()) {
        renderOnce();
        return;
      }

      const delta = lastTime === 0 ? 1 : Math.min((time - lastTime) / 16.67, 2);
      lastTime = time;

      const dark = isDarkRef.current;
      if (dark !== lastDarkState) {
        lastDarkState = dark;
        applyThemeToMaterials(dark);
      }

      mouseX += (targetX - mouseX) * 0.035;
      mouseY += (targetY - mouseY) * 0.035;

      particles.rotation.y += 0.0009 * delta;
      particles.rotation.x = mouseY * 0.006;
      particles.rotation.z = mouseX * 0.003;

      lineMesh.rotation.copy(particles.rotation);

      const pointArray = particleGeometry.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i += 1) {
        const offset = i * 3;
        pointArray[offset] += velocities[i].x * delta;
        pointArray[offset + 1] += velocities[i].y * delta;
        pointArray[offset + 2] += velocities[i].z * delta;

        if (Math.abs(pointArray[offset]) > 62) velocities[i].x *= -1;
        if (Math.abs(pointArray[offset + 1]) > 43) velocities[i].y *= -1;
        if (Math.abs(pointArray[offset + 2]) > 29) velocities[i].z *= -1;
      }
      particleGeometry.attributes.position.needsUpdate = true;
      updateConnections();

      orbitalGroup.rotation.y += 0.0014 * delta;
      orbitalGroup.rotation.x = 0.08 + mouseY * 0.002;
      orbitalGroup.rotation.z = mouseX * 0.0015;
      core.rotation.x += 0.002 * delta;
      core.rotation.y -= 0.0015 * delta;
      satellites.rotation.y -= 0.003 * delta;

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (shouldAnimate() && animationFrameId === null) {
        lastTime = 0;
        animationFrameId = requestAnimationFrame(animate);
      } else if (prefersReducedMotion) {
        renderOnce();
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!finePointerQuery.matches) return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      const y = Math.max(-1, Math.min(1, -(((event.clientY - rect.top) / rect.height) * 2 - 1)));
      targetX = x * 12;
      targetY = y * 9;
    };

    const handlePointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const handleMotionPreferenceChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        stopLoop();
        renderOnce();
      } else {
        startLoop();
      }
    };

    const handleVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) startLoop();
      else stopLoop();
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      stopLoop();
    };

    const handleContextRestored = () => {
      isContextLost = false;
      renderOnce();
      startLoop();
    };

    const resizeScene = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      renderOnce();
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(resizeScene)
      : null;
    resizeObserver?.observe(container);
    if (!resizeObserver) {
      window.addEventListener('resize', resizeScene, { passive: true });
    }

    const intersectionObserver = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          isInViewport = entries[0]?.isIntersecting ?? true;
          if (isInViewport) startLoop();
          else stopLoop();
        }, { threshold: 0.01 })
      : null;
    intersectionObserver?.observe(container);

    // The canvas is intentionally pointer-transparent; listen at window level.
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('blur', handlePointerLeave);
    reducedMotionQuery.addEventListener('change', handleMotionPreferenceChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    applyThemeToMaterials(lastDarkState);
    updateConnections();
    renderOnce();
    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', resizeScene);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('blur', handlePointerLeave);
      reducedMotionQuery.removeEventListener('change', handleMotionPreferenceChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (renderOnceRef.current === renderOnce) {
        renderOnceRef.current = null;
      }

      particleGeometry.dispose();
      particleMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      outerRing.geometry.dispose();
      innerRing.geometry.dispose();
      ringMaterial.dispose();
      ringAccentMaterial.dispose();
      coreGeometry.dispose();
      coreMaterial.dispose();
      satelliteGeometry.dispose();
      satelliteMaterial.dispose();

      scene.clear();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 overflow-hidden opacity-80 pointer-events-none"
      aria-hidden="true"
    />
  );
};
