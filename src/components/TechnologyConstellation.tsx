import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Cpu,
  ExternalLink,
  FolderGit2,
  Github,
  Layers,
  RotateCcw,
  Search,
  X,
  ZoomIn,
  ZoomOut,
  ArrowDownRight,
} from 'lucide-react';
import type { CmsProject } from '../types/cms';
import type { SkillCategory } from '../types/portfolio';
import { useTheme } from '../context/ThemeContext';
import { useCmsPortfolio } from '../context/CmsContext';
import type { ThemeVariant } from '../utils/theme';
import {
  buildTechConstellationGraph,
  type ConstellationNode,
} from '../utils/portfolioIntelligence';
import { detectLowPowerDevice } from '../utils/lowPower';

const _edgeHighlightColor = new THREE.Color();
const _edgeMutedColor = new THREE.Color();

const CONSTELLATION_PALETTES: Record<
  ThemeVariant,
  {
    project: number;
    category: number;
    tech: number;
    selected: number;
    edgeHot: number;
    edgeMuted: number;
    dotCategory: string;
    dotTech: string;
    dotProject: string;
  }
> = {
  signal: {
    project: 0xff5b2e,
    category: 0xf3f1ea,
    tech: 0x8b8f99,
    selected: 0x7cf4d2,
    edgeHot: 0xff5b2e,
    edgeMuted: 0x262c38,
    dotCategory: '#F3F1EA',
    dotTech: '#8B8F99',
    dotProject: '#FF5B2E',
  },
  paper: {
    project: 0xb93814,
    category: 0x0b0c0f,
    tech: 0x525763,
    selected: 0x0e6b56,
    edgeHot: 0xff5b2e,
    edgeMuted: 0xd5cec0,
    dotCategory: '#0B0C0F',
    dotTech: '#525763',
    dotProject: '#B93814',
  },
  'omega-dark': {
    project: 0x22d3ee,
    category: 0x818cf8,
    tech: 0x94a3b8,
    selected: 0xf59e0b,
    edgeHot: 0x22d3ee,
    edgeMuted: 0x334155,
    dotCategory: '#818cf8',
    dotTech: '#94a3b8',
    dotProject: '#22d3ee',
  },
  'neural-light': {
    project: 0x0e7490,
    category: 0x4338ca,
    tech: 0x475569,
    selected: 0xd97706,
    edgeHot: 0x4338ca,
    edgeMuted: 0xcbd5e1,
    dotCategory: '#4338ca',
    dotTech: '#475569',
    dotProject: '#0e7490',
  },
  midnight: {
    project: 0x38bdf8,
    category: 0x3b82f6,
    tech: 0x94a8c4,
    selected: 0xfbbf24,
    edgeHot: 0x60a5fa,
    edgeMuted: 0x243b5e,
    dotCategory: '#3b82f6',
    dotTech: '#94a8c4',
    dotProject: '#38bdf8',
  },
  aurora: {
    project: 0x34d399,
    category: 0x2dd4bf,
    tech: 0x8bbeb6,
    selected: 0xfde047,
    edgeHot: 0x2dd4bf,
    edgeMuted: 0x164e52,
    dotCategory: '#2dd4bf',
    dotTech: '#8bbeb6',
    dotProject: '#34d399',
  },
  'cosmic-blue': {
    project: 0x7dd3fc,
    category: 0x0ea5e9,
    tech: 0x93b7d8,
    selected: 0xfbbf24,
    edgeHot: 0x38bdf8,
    edgeMuted: 0x163d66,
    dotCategory: '#0ea5e9',
    dotTech: '#93b7d8',
    dotProject: '#7dd3fc',
  },
  monochrome: {
    project: 0xfafafa,
    category: 0xd4d4d8,
    tech: 0x71717a,
    selected: 0xffffff,
    edgeHot: 0xf4f4f5,
    edgeMuted: 0x3f3f46,
    dotCategory: '#d4d4d8',
    dotTech: '#71717a',
    dotProject: '#fafafa',
  },
};

interface TechnologyConstellationProps {
  skillCategories: SkillCategory[];
  projects: CmsProject[];
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(renderer);
  } catch {
    return false;
  }
}

export const TechnologyConstellation: React.FC<TechnologyConstellationProps> = ({
  skillCategories,
  projects,
}) => {
  const { themeVariant } = useTheme();
  const { effectiveAnimationIntensity } = useCmsPortfolio();
  const activePalette = CONSTELLATION_PALETTES[themeVariant] || CONSTELLATION_PALETTES['omega-dark'];

  const graph = useMemo(
    () => buildTechConstellationGraph(skillCategories, projects),
    [skillCategories, projects]
  );

  const defaultNodeId = useMemo(() => {
    const firstProj = graph.nodes.find((n) => n.kind === 'project');
    return firstProj?.id || graph.nodes[0]?.id || '';
  }, [graph.nodes]);

  const [selectedId, setSelectedId] = useState<string>(defaultNodeId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [filterKind, setFilterKind] = useState<'all' | 'project' | 'technology' | 'category'>('all');
  const [nodeSearch, setNodeSearch] = useState<string>('');
  const [zoomDistance, setZoomDistance] = useState<number>(12.5);
  const [webglActive, setWebglActive] = useState<boolean>(effectiveAnimationIntensity !== 'off');
  const [contextLost, setContextLost] = useState<boolean>(false);

  const canvasHostRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef(selectedId);
  const zoomRef = useRef(zoomDistance);
  const themeVariantRef = useRef<ThemeVariant>(themeVariant);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const resetRotationRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!graph.nodes.some((n) => n.id === selectedId)) {
      setSelectedId(defaultNodeId);
    }
  }, [graph.nodes, selectedId, defaultNodeId]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    requestRenderRef.current?.();
  }, [selectedId]);

  useEffect(() => {
    zoomRef.current = zoomDistance;
    requestRenderRef.current?.();
  }, [zoomDistance]);

  useEffect(() => {
    themeVariantRef.current = themeVariant;
    requestRenderRef.current?.();
  }, [themeVariant]);

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedId) || graph.nodes[0] || null,
    [graph.nodes, selectedId]
  );

  const connectedNodes = useMemo(() => {
    if (!selectedNode) return [];
    const set = new Set(selectedNode.connectedIds);
    return graph.nodes.filter((n) => set.has(n.id));
  }, [graph.nodes, selectedNode]);

  const visibleDirectoryNodes = useMemo(() => {
    const q = nodeSearch.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (filterKind !== 'all' && n.kind !== filterKind) return false;
      if (!q) return true;
      return (
        n.label.toLowerCase().includes(q) ||
        (n.categoryTitle && n.categoryTitle.toLowerCase().includes(q)) ||
        n.description.toLowerCase().includes(q)
      );
    });
  }, [graph.nodes, filterKind, nodeSearch]);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host || effectiveAnimationIntensity === 'off' || graph.nodes.length === 0) {
      setWebglActive(false);
      return;
    }

    const width = Math.max(300, host.clientWidth || 640);
    const height = Math.max(320, host.clientHeight || 440);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 2.2, zoomRef.current);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglActive(false);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    setContextLost(false);
    setWebglActive(true);

    while (host.firstChild) host.removeChild(host.firstChild);
    host.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
    dirLight.position.set(8, 12, 14);
    scene.add(ambient, dirLight);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const catGeo = new THREE.OctahedronGeometry(0.36, 0);
    const techGeo = new THREE.SphereGeometry(0.22, 14, 14);
    const projGeo = new THREE.IcosahedronGeometry(0.42, 0);

    const meshEntries: {
      node: ConstellationNode;
      mesh: THREE.Mesh;
      material: THREE.MeshStandardMaterial;
    }[] = [];

    const nodeById = new Map<string, ConstellationNode>();
    for (const node of graph.nodes) {
      nodeById.set(node.id, node);
      const baseColor =
        node.kind === 'project'
          ? 0x06b6d4
          : node.kind === 'category'
            ? 0x6366f1
            : 0x94a3b8;

      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        roughness: node.kind === 'project' ? 0.24 : 0.45,
        metalness: node.kind === 'project' ? 0.72 : 0.35,
        emissive: new THREE.Color(baseColor),
        emissiveIntensity: 0.15,
      });

      const geo =
        node.kind === 'category' ? catGeo : node.kind === 'project' ? projGeo : techGeo;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(node.x, node.y, node.z);
      mesh.userData = { nodeId: node.id };
      worldGroup.add(mesh);
      meshEntries.push({ node, mesh, material: mat });
    }

    // Edges geometry
    const edgePositions = new Float32Array(graph.edges.length * 6);
    const edgeColors = new Float32Array(graph.edges.length * 6);
    const edgeGeo = new THREE.BufferGeometry();

    graph.edges.forEach((edge, i) => {
      const s = nodeById.get(edge.sourceId);
      const t = nodeById.get(edge.targetId);
      if (!s || !t) return;
      edgePositions[i * 6] = s.x;
      edgePositions[i * 6 + 1] = s.y;
      edgePositions[i * 6 + 2] = s.z;
      edgePositions[i * 6 + 3] = t.x;
      edgePositions[i * 6 + 4] = t.y;
      edgePositions[i * 6 + 5] = t.z;
    });

    edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
    edgeGeo.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));

    const edgeMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
    });
    const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
    worldGroup.add(edgeLines);

    const updateVisualEmphasis = () => {
      const activeId = selectedIdRef.current;
      const activeNode = nodeById.get(activeId);
      const connectedSet = new Set(activeNode?.connectedIds || []);
      const palette =
        CONSTELLATION_PALETTES[themeVariantRef.current] ||
        CONSTELLATION_PALETTES['omega-dark'];

      for (const entry of meshEntries) {
        const isSelected = entry.node.id === activeId;
        const isNeighbor = connectedSet.has(entry.node.id);
        const scale = isSelected ? 1.48 : isNeighbor ? 1.18 : 0.9;
        entry.mesh.scale.setScalar(scale);

        const defaultColor =
          entry.node.kind === 'project'
            ? palette.project
            : entry.node.kind === 'category'
              ? palette.category
              : palette.tech;

        entry.material.color.setHex(isSelected ? palette.selected : defaultColor);
        entry.material.emissive.setHex(isSelected ? palette.selected : defaultColor);
        entry.material.emissiveIntensity = isSelected ? 0.55 : isNeighbor ? 0.3 : 0.08;
      }

      const colorAttr = edgeGeo.getAttribute('color') as THREE.BufferAttribute;
      const cArr = colorAttr.array as Float32Array;
      _edgeHighlightColor.setHex(palette.edgeHot);
      _edgeMutedColor.setHex(palette.edgeMuted);

      graph.edges.forEach((edge, i) => {
        const isHot = edge.sourceId === activeId || edge.targetId === activeId;
        const c = isHot ? _edgeHighlightColor : _edgeMutedColor;
        cArr[i * 6] = c.r;
        cArr[i * 6 + 1] = c.g;
        cArr[i * 6 + 2] = c.b;
        cArr[i * 6 + 3] = c.r;
        cArr[i * 6 + 4] = c.g;
        cArr[i * 6 + 5] = c.b;
      });
      colorAttr.needsUpdate = true;
    };

    let disposed = false;
    let rafId = 0;
    let yaw = 0.35;
    let pitch = 0.16;
    let dragging = false;
    let pointerMoved = false;
    let lastX = 0;
    let lastY = 0;
    let lastRaycastMs = 0;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const drawFrame = () => {
      if (disposed || !renderer) return;
      updateVisualEmphasis();
      worldGroup.rotation.y = yaw;
      worldGroup.rotation.x = pitch;
      camera.position.z = zoomRef.current;
      renderer.render(scene, camera);
    };

    requestRenderRef.current = () => {
      if (!rafId && !disposed) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          drawFrame();
        });
      }
    };

    resetRotationRef.current = () => {
      yaw = 0.35;
      pitch = 0.16;
      setZoomDistance(12.5);
      requestRenderRef.current?.();
    };

    const pickMeshes = meshEntries.map((m) => m.mesh);
    const pickNodeAtEvent = (ev: PointerEvent): string | null => {
      if (!renderer) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -(((ev.clientY - rect.top) / rect.height) * 2 - 1);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData?.nodeId;
        return typeof hitId === 'string' ? hitId : null;
      }
      return null;
    };

    const dom = renderer.domElement;
    const onPointerDown = (ev: PointerEvent) => {
      dragging = true;
      pointerMoved = false;
      lastX = ev.clientX;
      lastY = ev.clientY;
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (dragging) {
        const dx = ev.clientX - lastX;
        const dy = ev.clientY - lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) pointerMoved = true;
        lastX = ev.clientX;
        lastY = ev.clientY;
        yaw += dx * 0.008;
        pitch = Math.max(-0.85, Math.min(0.85, pitch + dy * 0.006));
        requestRenderRef.current?.();
        return;
      }
      const now = performance.now();
      if (now - lastRaycastMs < 32) return;
      lastRaycastMs = now;
      const hit = pickNodeAtEvent(ev);
      setHoveredId(hit);
      dom.style.cursor = hit ? 'pointer' : 'grab';
    };
    const onPointerUp = (ev: PointerEvent) => {
      const wasClick = dragging && !pointerMoved;
      dragging = false;
      if (wasClick) {
        const hit = pickNodeAtEvent(ev);
        if (hit) {
          setSelectedId(hit);
        }
      }
    };

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      setContextLost(true);
      setWebglActive(false);
    };
    const onContextRestored = () => {
      if (disposed) return;
      setContextLost(false);
      setWebglActive(true);
      drawFrame();
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('webglcontextlost', onContextLost, false);
    dom.addEventListener('webglcontextrestored', onContextRestored, false);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!host || !renderer) return;
      const nextW = Math.max(300, host.clientWidth || 640);
      const nextH = Math.max(320, host.clientHeight || 440);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
      drawFrame();
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Initial synchronous draw (skip compile on software GL)
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    drawFrame();

    // Gentle orbital drift ONLY when visible, tab active, capable hardware, and motion enabled
    let driftTimer: number | null = null;
    let isConstellationVisible = true;
    const allowDrift =
      !isSoftwareGl &&
      !detectLowPowerDevice() &&
      (effectiveAnimationIntensity === 'full' || effectiveAnimationIntensity === 'balanced');
    const stepMs = effectiveAnimationIntensity === 'full' ? 32 : 55;

    const startDrift = () => {
      if (!allowDrift || driftTimer !== null || disposed || !isConstellationVisible || document.hidden) return;
      driftTimer = window.setInterval(() => {
        if (!dragging && !disposed && isConstellationVisible && !document.hidden) {
          yaw += 0.003;
          requestRenderRef.current?.();
        }
      }, stepMs);
    };

    const stopDrift = () => {
      if (driftTimer !== null) {
        window.clearInterval(driftTimer);
        driftTimer = null;
      }
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              isConstellationVisible = Boolean(entries[0]?.isIntersecting);
              if (isConstellationVisible) startDrift();
              else stopDrift();
            },
            { threshold: 0.05 }
          )
        : null;
    io?.observe(host);

    const onVisibility = () => {
      if (document.hidden) stopDrift();
      else startDrift();
    };
    document.addEventListener('visibilitychange', onVisibility);
    startDrift();

    return () => {
      disposed = true;
      stopDrift();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) cancelAnimationFrame(rafId);
      requestRenderRef.current = null;
      resetRotationRef.current = null;
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('webglcontextlost', onContextLost, false);
      dom.removeEventListener('webglcontextrestored', onContextRestored, false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);

      catGeo.dispose();
      techGeo.dispose();
      projGeo.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      for (const entry of meshEntries) {
        entry.material.dispose();
      }
      renderer?.dispose();
      if (host.contains(dom)) {
        host.removeChild(dom);
      }
    };
  }, [graph, effectiveAnimationIntensity]);

  return (
    <div
      data-testid="skills-constellation-view"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
    >
      {/* Interactive 3D / Spatial Viewport */}
      <div className="lg:col-span-7 theme-card-surface rounded-2xl overflow-hidden flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-300">
            <Cpu className="w-4 h-4 theme-text-accent" />
            <span className="font-semibold text-slate-900 dark:text-white">
              Interactive Tech-to-Project Graph
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              ({graph.nodes.length} nodes · {graph.edges.length} links)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomDistance((z) => Math.max(7.5, Number((z - 1.5).toFixed(1))))}
              aria-label="Zoom in constellation"
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomDistance((z) => Math.min(20, Number((z + 1.5).toFixed(1))))}
              aria-label="Zoom out constellation"
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => resetRotationRef.current?.()}
              aria-label="Reset constellation view"
              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="relative h-[380px] sm:h-[430px] bg-slate-950/[0.03] dark:bg-slate-950/60">
          <div
            ref={canvasHostRef}
            data-testid="skills-constellation-canvas"
            className={`w-full h-full ${webglActive ? 'touch-none' : ''}`}
          />

          {!webglActive && (
            <div className="absolute inset-0 p-4 overflow-auto flex flex-col justify-center items-center text-center">
              <p className="text-xs font-mono text-slate-600 dark:text-slate-400 mb-4">
                {contextLost
                  ? 'Graphics context interrupted — showing interactive node map'
                  : 'Static Accessibility Graph (Motion Off or WebGL Disabled)'}
              </p>
              <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                {graph.nodes.slice(0, 18).map((node) => {
                  const isSel = selectedNode?.id === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer transition-colors ${
                        isSel
                          ? 'theme-accent-active'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {node.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom legend strip */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[var(--bg-card-elevated)]/95 border border-[var(--border-subtle)] text-[11px] font-mono pointer-events-none">
            <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activePalette.dotCategory }} /> Categories
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activePalette.dotTech }} /> Technologies
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: activePalette.dotProject }} /> Projects
              </span>
            </div>
            <span className="text-slate-600 dark:text-slate-400">
              {hoveredId
                ? `Inspect: ${graph.nodes.find((n) => n.id === hoveredId)?.label ?? ''}`
                : 'Drag to orbit · Click any node'}
            </span>
          </div>
        </div>
      </div>

      {/* Synchronized Inspector & Accessible Node Directory */}
      <div className="lg:col-span-5 theme-card-surface rounded-2xl p-5 flex flex-col justify-between gap-5">
        {selectedNode ? (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider theme-text-secondary-accent font-semibold">
                  {selectedNode.kind === 'project'
                    ? 'Project Architecture Node'
                    : selectedNode.kind === 'category'
                      ? 'Domain Category Hub'
                      : `Technology · ${selectedNode.categoryTitle || 'Stack'}`}
                </span>
                <h3
                  data-testid="constellation-selected-title"
                  className="text-xl font-bold text-slate-900 dark:text-white mt-0.5"
                >
                  {selectedNode.label}
                </h3>
              </div>
              {selectedNode.kind === 'project' ? (
                <FolderGit2 className="w-5 h-5 theme-text-secondary-accent shrink-0" />
              ) : (
                <Layers className="w-5 h-5 theme-text-accent shrink-0" />
              )}
            </div>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {selectedNode.description}
            </p>

            {selectedNode.kind === 'project' && selectedNode.projectId && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={`#project-card-${selectedNode.projectId}`}
                  className="theme-btn-primary px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5"
                >
                  <span>Jump to Project</span>
                  <ArrowDownRight className="w-3.5 h-3.5" />
                </a>
                {selectedNode.githubUrl && (
                  <a
                    href={selectedNode.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="theme-btn-secondary px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>Source</span>
                  </a>
                )}
                {selectedNode.liveUrl && (
                  <a
                    href={selectedNode.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="theme-btn-cyan px-3 py-1.5 text-xs font-semibold rounded-lg gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Live</span>
                  </a>
                )}
              </div>
            )}

            {/* Connected Graph Neighbors */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                Connected Nodes ({connectedNodes.length})
              </div>
              {connectedNodes.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  No direct links registered for this node yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {connectedNodes.map((neighbor) => (
                    <button
                      key={neighbor.id}
                      type="button"
                      onClick={() => setSelectedId(neighbor.id)}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 hover:border-[var(--border-accent)] cursor-pointer transition-colors"
                    >
                      {neighbor.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {/* Accessible Quick Node Switcher */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
              Explore Nodes
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono">
              {(['all', 'project', 'technology', 'category'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setFilterKind(kind)}
                  className={`px-2 py-0.5 rounded border cursor-pointer capitalize ${
                    filterKind === kind
                      ? 'theme-accent-active font-semibold'
                      : 'border-[var(--border-subtle)] text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {kind}
                </button>
              ))}
            </div>
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={nodeSearch}
              onChange={(e) => setNodeSearch(e.target.value)}
              data-testid="constellation-search-input"
              placeholder="Search nodes (e.g. React, Firebase, SkillSync)..."
              aria-label="Search technology constellation nodes"
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring-color)]"
            />
            {nodeSearch && (
              <button
                type="button"
                onClick={() => setNodeSearch('')}
                aria-label="Clear node search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-36 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
            {visibleDirectoryNodes.length === 0 ? (
              <p className="text-xs text-slate-600 dark:text-slate-400 py-1">
                No nodes matched &ldquo;{nodeSearch}&rdquo;.
              </p>
            ) : (
              visibleDirectoryNodes.map((node) => {
                const active = node.id === selectedNode?.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    data-testid={`constellation-node-${node.id}`}
                    onClick={() => setSelectedId(node.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors ${
                      active
                        ? 'theme-accent-active font-semibold'
                        : 'bg-white dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-[var(--border-subtle)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    {node.label}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
