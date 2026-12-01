import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { LandmarkId } from '../../game/types';

export interface ClayCityCanvasProps {
  isNight: boolean;
  visitedToday: LandmarkId[];
  onSelectLandmark: (id: LandmarkId) => void;
  celebrationTick?: number;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(19, 17, 21);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);

function createClayBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Large soft sculpting thumbprints / undulations
    for (let i = 0; i < 45; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 18 + Math.random() * 28;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
      const peak = Math.random() > 0.5 ? 148 : 108;
      grad.addColorStop(0, `rgba(${peak},${peak},${peak},0.28)`);
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Medium clay-tool sculpting ridges
    ctx.lineCap = 'round';
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const len = 10 + Math.random() * 20;
      const angle = Math.random() * Math.PI * 2;
      const v = Math.floor(112 + Math.random() * 34);
      ctx.strokeStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.lineWidth = 2 + Math.random() * 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(angle + 0.35) * len * 0.5,
        y + Math.sin(angle + 0.35) * len * 0.5,
        x + Math.cos(angle) * len,
        y + Math.sin(angle) * len
      );
      ctx.stroke();
    }

    // Fine clay grain
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = Math.floor(112 + Math.random() * 32);
      ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      ctx.beginPath();
      ctx.arc(x, y, Math.random() * 1.6 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

interface LandmarkEntry {
  id: LandmarkId;
  label: string;
  group: THREE.Group;
  pin: THREE.Mesh;
  pinBaseY: number;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  visitedBadge: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
}

interface Particle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface Citizen {
  group: THREE.Group;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  speed: number;
  phase: number;
}

interface DayNightRefs {
  hemi: THREE.HemisphereLight;
  sun: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
  fog: THREE.FogExp2;
  islandMat: THREE.MeshStandardMaterial;
  windowMat: THREE.MeshStandardMaterial;
  lanternLights: THREE.PointLight[];
  lanternBulbs: THREE.MeshBasicMaterial[];
  lanternHalos: THREE.MeshBasicMaterial[];
}

export const ClayCityCanvas: React.FC<ClayCityCanvasProps> = ({
  isNight,
  visitedToday,
  onSelectLandmark,
  celebrationTick = 0,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectLandmark);
  onSelectRef.current = onSelectLandmark;

  const visitedRef = useRef<LandmarkId[]>(visitedToday);
  visitedRef.current = visitedToday;

  const isNightRef = useRef(isNight);
  isNightRef.current = isNight;

  const dayNightRefs = useRef<DayNightRefs | null>(null);
  const resetCameraFnRef = useRef<(() => void) | null>(null);
  const spawnBurstFnRef = useRef<((pos?: THREE.Vector3, count?: number) => void) | null>(null);
  const prevCelebrationTickRef = useRef(celebrationTick);

  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleResetCamera = useCallback(() => {
    resetCameraFnRef.current?.();
  }, []);

  // Main WebGL scene setup (runs once on mount)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 460;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialNight = isNightRef.current;
    const fog = new THREE.FogExp2(
      initialNight ? 0x1d2342 : 0xdff2ff,
      initialNight ? 0.014 : 0.0085
    );
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 5.5;
    controls.minDistance = 13;
    controls.maxDistance = 36;
    controls.enablePan = false;
    controls.target.copy(DEFAULT_CAMERA_TARGET);

    // Smooth camera reset state
    let cameraResetting = false;
    const handleControlStart = () => {
      cameraResetting = false;
    };
    controls.addEventListener('start', handleControlStart);

    resetCameraFnRef.current = () => {
      cameraResetting = true;
    };

    const bumpTex = createClayBumpTexture();

    // Shared material cache for static scenery/props
    const staticMatCache = new Map<string, THREE.MeshStandardMaterial>();
    const clayMat = (color: number, roughness = 0.72, tag = 'static') => {
      const key = `${tag}:${color}:${roughness}`;
      const existing = staticMatCache.get(key);
      if (existing) return existing;
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.03,
        bumpMap: bumpTex,
        bumpScale: 0.04,
      });
      staticMatCache.set(key, mat);
      return mat;
    };

    // Per-landmark isolated material factory (prevents hover emissive bleed)
    const landmarkMatCaches = new Map<LandmarkId, Map<string, THREE.MeshStandardMaterial>>();
    const landmarkMatLists = new Map<LandmarkId, THREE.MeshStandardMaterial[]>();
    const getLandmarkMat = (id: LandmarkId, color: number, roughness = 0.72) => {
      let cache = landmarkMatCaches.get(id);
      if (!cache) {
        cache = new Map();
        landmarkMatCaches.set(id, cache);
      }
      const key = `${color}:${roughness}`;
      const existing = cache.get(key);
      if (existing) return existing;
      const mat = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.03,
        bumpMap: bumpTex,
        bumpScale: 0.04,
        emissive: new THREE.Color(0x000000),
        emissiveIntensity: 0,
      });
      cache.set(key, mat);
      const list = landmarkMatLists.get(id) ?? [];
      list.push(mat);
      landmarkMatLists.set(id, list);
      return mat;
    };

    // Shared window material (glows warmly at night)
    const windowMat = new THREE.MeshStandardMaterial({
      color: initialNight ? 0xffe49e : 0xaad8ff,
      roughness: 0.25,
      metalness: 0.05,
      emissive: new THREE.Color(0xffc966),
      emissiveIntensity: initialNight ? 0.85 : 0.05,
    });

    // Lighting
    const hemi = new THREE.HemisphereLight(
      initialNight ? 0x8ea6ff : 0xfff8eb,
      initialNight ? 0x2a2540 : 0xd9c2a3,
      initialNight ? 0.82 : 1.15
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(
      initialNight ? 0xffd27d : 0xfff3d6,
      initialNight ? 0.92 : 1.45
    );
    sun.position.set(14, 24, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    // Cool rim DirectionalLight
    const rim = new THREE.DirectionalLight(
      initialNight ? 0x6b8cff : 0xb8e2ff,
      initialNight ? 0.72 : 0.55
    );
    rim.position.set(-16, 12, -16);
    scene.add(rim);

    // Expanded 28x28 Clay Island (dedicated material so day/night color updates cleanly)
    const islandMat = new THREE.MeshStandardMaterial({
      color: initialNight ? 0x467352 : 0x7fd88d,
      roughness: 0.8,
      metalness: 0.03,
      bumpMap: bumpTex,
      bumpScale: 0.04,
    });
    const island = new THREE.Mesh(
      new RoundedBoxGeometry(28, 1.5, 28, 4, 0.55),
      islandMat
    );
    island.position.y = -0.75;
    island.receiveShadow = true;
    scene.add(island);

    // Blue Clay River on the East Side + Shimmer Ripples
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x5ec8ff,
      roughness: 0.25,
      metalness: 0.08,
      bumpMap: bumpTex,
      bumpScale: 0.015,
    });
    const river = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.16, 26, 2, 0.08),
      riverMat
    );
    river.position.set(10.8, 0.02, 0);
    scene.add(river);

    const riverRipples: Array<{ mesh: THREE.Mesh; baseZ: number; speed: number }> = [];
    const rippleMat = clayMat(0xb8ecff, 0.2, 'ripple');
    for (let i = 0; i < 8; i++) {
      const ripple = new THREE.Mesh(
        new RoundedBoxGeometry(0.95, 0.03, 0.35, 1, 0.015),
        rippleMat
      );
      const bz = -10.5 + i * 3.0;
      ripple.position.set(10.8 + (i % 2 === 0 ? -0.35 : 0.35), 0.11, bz);
      scene.add(ripple);
      riverRipples.push({ mesh: ripple, baseZ: bz, speed: 0.45 + (i % 3) * 0.12 });
    }

    // Detailed Arch Bridge with Railings
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(10.8, 0, 0);
    const bridgeDeck = new THREE.Mesh(
      new RoundedBoxGeometry(3.5, 0.32, 2.3, 3, 0.14),
      clayMat(0xff9e64)
    );
    bridgeDeck.position.y = 0.34;
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    bridgeGroup.add(bridgeDeck);

    const bridgeArch = new THREE.Mesh(
      new RoundedBoxGeometry(2.8, 0.28, 2.1, 3, 0.12),
      clayMat(0xe8834a)
    );
    bridgeArch.position.y = 0.18;
    bridgeArch.castShadow = true;
    bridgeGroup.add(bridgeArch);

    // Bridge railings & posts
    for (const zSide of [-1.02, 1.02]) {
      const rail = new THREE.Mesh(
        new RoundedBoxGeometry(3.3, 0.1, 0.1, 2, 0.04),
        clayMat(0xfff1d6)
      );
      rail.position.set(0, 0.72, zSide);
      rail.castShadow = true;
      bridgeGroup.add(rail);
      for (let px = -1.4; px <= 1.41; px += 0.7) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 0.34, 8),
          clayMat(0xd96b52)
        );
        post.position.set(px, 0.56, zSide);
        post.castShadow = true;
        bridgeGroup.add(post);
      }
    }
    scene.add(bridgeGroup);

    // Expanded Multi-Block Road Network
    const roadMat = clayMat(0x6b6770, 0.85);
    const roadSegments: Array<[number, number, number, number]> = [
      [0, -7.5, 17.6, 1.6],
      [0, 7.5, 17.6, 1.6],
      [-8.0, 0, 1.6, 16.4],
      [8.0, 0, 1.6, 16.4],
      [0, 0, 16.0, 1.3],
      [0, 0, 1.3, 15.0],
    ];
    for (const [x, z, w, d] of roadSegments) {
      const seg = new THREE.Mesh(new RoundedBoxGeometry(w, 0.14, d, 2, 0.05), roadMat);
      seg.position.set(x, 0.05, z);
      seg.receiveShadow = true;
      scene.add(seg);
    }

    // Zebra Crosswalk Stripes near Center
    const stripeMat = clayMat(0xffffff, 0.6);
    for (let i = -2; i <= 2; i++) {
      const s1 = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.04, 0.9, 1, 0.02), stripeMat);
      s1.position.set(i * 0.32, 0.13, -1.3);
      scene.add(s1);
    }

    // Helper: Cute Clay Trees & Detailed Taiwanese Townhouses
    const addClayTree = (x: number, z: number, scale = 1) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 0.85 * scale, 10),
        clayMat(0x8d5b4c)
      );
      trunk.position.y = 0.42 * scale;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.72 * scale, 14, 12),
        clayMat(0x52c47c)
      );
      crown.position.y = 1.15 * scale;
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(x, 0, z);
      scene.add(tree);
    };

    const addTownhouse = (x: number, z: number, color: number, floors = 2) => {
      const h = floors * 0.9;
      const house = new THREE.Group();
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, h, 1.5, 3, 0.14), clayMat(color));
      body.position.y = h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      const roof = new THREE.Mesh(new RoundedBoxGeometry(1.65, 0.22, 1.65, 2, 0.08), clayMat(0xd96b52));
      roof.position.y = h + 0.1;
      roof.castShadow = true;
      house.add(body, roof);

      // Front door
      const door = new THREE.Mesh(
        new RoundedBoxGeometry(0.36, 0.56, 0.08, 2, 0.03),
        clayMat(0x8d5b4c)
      );
      door.position.set(0, 0.28, 0.75);
      house.add(door);

      // Windows per floor (front & back)
      for (let f = 0; f < floors; f++) {
        const wy = 0.52 + f * 0.85;
        for (const wx of [-0.42, 0.42]) {
          if (f === 0 && wx === 0) continue;
          const winF = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.28, 0.06, 1, 0.02), windowMat);
          winF.position.set(wx, wy, 0.75);
          house.add(winF);
        }
      }

      house.position.set(x, 0, z);
      scene.add(house);
    };

    // Trees & Residential Neighborhoods
    addClayTree(-3.5, -3.5, 1.1);
    addClayTree(3.5, -3.5, 1.0);
    addClayTree(-3.5, 3.5, 1.0);
    addClayTree(3.5, 3.5, 1.15);
    addClayTree(-11.5, -10.5, 1.25);
    addClayTree(-11.5, 10.5, 1.2);
    addClayTree(12.6, -9.5, 1.15);
    addClayTree(12.6, 9.5, 1.2);

    addTownhouse(-4.2, -2.0, 0xfff1d6, 2);
    addTownhouse(-2.2, -4.0, 0xffd6e0, 3);
    addTownhouse(4.0, -2.0, 0xdcf4ff, 2);
    addTownhouse(2.2, 4.0, 0xe8f9ee, 3);
    addTownhouse(-4.2, 2.0, 0xffe8cc, 2);
    addTownhouse(12.5, -4.0, 0xfff1d6, 2);
    addTownhouse(12.5, 4.0, 0xdcf4ff, 3);

    // Interactive Landmark Registry
    const interactiveMeshes: THREE.Object3D[] = [];
    const landmarks: LandmarkEntry[] = [];
    const landmarkPosMap = new Map<LandmarkId, THREE.Vector3>();
    let hoveredId: LandmarkId | null = null;

    const registerLandmark = (
      id: LandmarkId,
      label: string,
      group: THREE.Group,
      pinColor: number,
      pinHeight: number
    ) => {
      group.userData = { landmarkId: id, label };
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData = { landmarkId: id, label };
          interactiveMeshes.push(child);
        }
      });
      scene.add(group);
      landmarkPosMap.set(id, group.position.clone());

      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.42, 1),
        getLandmarkMat(id, pinColor, 0.4)
      );
      pin.position.set(group.position.x, pinHeight, group.position.z);
      pin.userData = { landmarkId: id, label };
      interactiveMeshes.push(pin);
      scene.add(pin);

      // Pulsing ground ring
      const ringMat = new THREE.MeshBasicMaterial({
        color: pinColor,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.08, 32), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(group.position.x, 0.04, group.position.z);
      scene.add(ring);

      // Floating 3D visited flag/checkmark badge
      const visitedBadge = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8),
        clayMat(0xffffff, 0.5)
      );
      pole.position.y = 0.5;
      const pennant = new THREE.Mesh(
        new RoundedBoxGeometry(0.55, 0.35, 0.08, 2, 0.03),
        clayMat(0x52c47c, 0.45)
      );
      pennant.position.set(0.28, 0.8, 0);
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        clayMat(0xffd15c, 0.35)
      );
      star.position.set(0, 1.12, 0);
      visitedBadge.add(pole, pennant, star);
      visitedBadge.position.set(group.position.x + 1.45, pinHeight - 0.8, group.position.z + 1.1);
      visitedBadge.visible = false;
      scene.add(visitedBadge);

      landmarks.push({
        id,
        label,
        group,
        pin,
        pinBaseY: pinHeight,
        ring,
        ringMat,
        visitedBadge,
        materials: landmarkMatLists.get(id) ?? [],
      });
    };

    // 1. 傳統早市 (Market) - North West: awning stripes + produce crates
    const market = new THREE.Group();
    market.position.set(-4.5, 0, -10.5);
    const mBase = new THREE.Mesh(
      new RoundedBoxGeometry(3.0, 1.3, 2.1, 3, 0.16),
      getLandmarkMat('market', 0xfff1d6)
    );
    mBase.position.y = 0.65;
    market.add(mBase);
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(
        new RoundedBoxGeometry(0.62, 0.34, 2.35, 2, 0.08),
        getLandmarkMat('market', i % 2 === 0 ? 0xff6b57 : 0xffffff)
      );
      stripe.position.set(i * 0.62, 1.44, 0.08);
      stripe.rotation.x = 0.12;
      market.add(stripe);
    }
    // Produce crates out front
    const crateColors = [0x52c47c, 0xff9f1c, 0xff5a5f];
    for (let c = 0; c < 3; c++) {
      const crate = new THREE.Mesh(
        new RoundedBoxGeometry(0.55, 0.32, 0.45, 2, 0.05),
        getLandmarkMat('market', 0xc98a4b)
      );
      crate.position.set(-0.85 + c * 0.85, 0.16, 1.25);
      const veggie = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        getLandmarkMat('market', crateColors[c])
      );
      veggie.position.set(-0.85 + c * 0.85, 0.36, 1.25);
      market.add(crate, veggie);
    }
    registerLandmark('market', '🥬 傳統早市', market, 0xff7e47, 2.8);

    // 2. 媽祖廟口 (Temple) - North East: upturned eaves + pillars + red lanterns
    const temple = new THREE.Group();
    temple.position.set(4.5, 0, -10.5);
    const tBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.7, 1.5, 2.1, 3, 0.16),
      getLandmarkMat('temple', 0xd94f4f)
    );
    tBody.position.y = 0.75;
    const tRoof = new THREE.Mesh(
      new RoundedBoxGeometry(3.4, 0.42, 2.7, 3, 0.16),
      getLandmarkMat('temple', 0xffbe3b)
    );
    tRoof.position.y = 1.68;
    const tTop = new THREE.Mesh(
      new RoundedBoxGeometry(1.9, 0.36, 1.5, 3, 0.14),
      getLandmarkMat('temple', 0xff9f1c)
    );
    tTop.position.y = 2.12;
    temple.add(tBody, tRoof, tTop);
    // Upturned eaves at 4 corners
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const eave = new THREE.Mesh(
          new RoundedBoxGeometry(0.65, 0.2, 0.55, 2, 0.06),
          getLandmarkMat('temple', 0xff9f1c)
        );
        eave.position.set(sx * 1.75, 1.88, sz * 1.32);
        eave.rotation.z = sx * 0.35;
        eave.rotation.x = sz * -0.25;
        temple.add(eave);
      }
      // Front red pillars
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 1.45, 10),
        getLandmarkMat('temple', 0xb83232)
      );
      pillar.position.set(sx * 1.15, 0.73, 1.12);
      temple.add(pillar);
      // Hanging red lanterns
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.2, 12, 12),
        getLandmarkMat('temple', 0xff3b3b, 0.45)
      );
      lantern.scale.set(1, 1.2, 1);
      lantern.position.set(sx * 0.85, 1.28, 1.25);
      temple.add(lantern);
    }
    registerLandmark('temple', '🏯 媽祖廟口', temple, 0xffd15c, 3.3);

    // 3. 幸福國小 (School) - West: clock hands + windows
    const school = new THREE.Group();
    school.position.set(-10.8, 0, -3.5);
    const sBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.3, 1.6, 3.4, 3, 0.18),
      getLandmarkMat('school', 0xffe07d)
    );
    sBody.position.y = 0.8;
    const sRoof = new THREE.Mesh(
      new RoundedBoxGeometry(2.5, 0.32, 3.6, 3, 0.1),
      getLandmarkMat('school', 0xff7e47)
    );
    sRoof.position.y = 1.7;
    const sClock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.16, 16),
      getLandmarkMat('school', 0xffffff)
    );
    sClock.rotation.z = Math.PI / 2;
    sClock.position.set(1.16, 1.22, 0);
    const sHourHand = new THREE.Mesh(
      new RoundedBoxGeometry(0.05, 0.18, 0.04, 1, 0.01),
      getLandmarkMat('school', 0x3d2c2e)
    );
    sHourHand.position.set(1.25, 1.28, 0);
    const sMinHand = new THREE.Mesh(
      new RoundedBoxGeometry(0.05, 0.04, 0.24, 1, 0.01),
      getLandmarkMat('school', 0xff5a5f)
    );
    sMinHand.position.set(1.25, 1.22, 0.08);
    school.add(sBody, sRoof, sClock, sHourHand, sMinHand);
    for (const wz of [-1.0, 1.0]) {
      const win = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.42, 0.55, 1, 0.02), windowMat);
      win.position.set(1.16, 0.72, wz);
      school.add(win);
    }
    registerLandmark('school', '🏫 幸福國小', school, 0x52c47c, 2.9);

    // 4. 寶島觀光夜市 (Night Market) - South West: overhead lantern strings
    const nightMarket = new THREE.Group();
    nightMarket.position.set(-10.8, 0, 4.0);
    const nmBase = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.35, 3.6, 3, 0.14),
      getLandmarkMat('nightmarket', 0x4a3b69)
    );
    nmBase.position.y = 0.18;
    const nmStall1 = new THREE.Mesh(
      new RoundedBoxGeometry(1.5, 1.1, 1.25, 3, 0.12),
      getLandmarkMat('nightmarket', 0xff5a5f)
    );
    nmStall1.position.set(0, 0.85, -0.95);
    const nmStall2 = new THREE.Mesh(
      new RoundedBoxGeometry(1.5, 1.1, 1.25, 3, 0.12),
      getLandmarkMat('nightmarket', 0xffd15c)
    );
    nmStall2.position.set(0, 0.85, 0.95);
    nightMarket.add(nmBase, nmStall1, nmStall2);
    // Overhead lantern string poles & lanterns
    for (const pz of [-1.55, 1.55]) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.07, 1.9, 8),
        getLandmarkMat('nightmarket', 0x3d2c2e)
      );
      pole.position.set(0.95, 1.1, pz);
      nightMarket.add(pole);
    }
    const stringBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8),
      getLandmarkMat('nightmarket', 0x3d2c2e)
    );
    stringBar.rotation.x = Math.PI / 2;
    stringBar.position.set(0.95, 2.0, 0);
    nightMarket.add(stringBar);
    for (let l = -2; l <= 2; l++) {
      const nl = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        getLandmarkMat('nightmarket', l % 2 === 0 ? 0xff5a5f : 0xffd15c, 0.4)
      );
      nl.position.set(0.95, 1.82, l * 0.62);
      nightMarket.add(nl);
    }
    registerLandmark('nightmarket', '🏮 寶島觀光夜市', nightMarket, 0xff5a5f, 2.8);

    // 5. 市民電視台 (TV) - East
    const tv = new THREE.Group();
    tv.position.set(6.2, 0, -4.0);
    const tvBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.1, 1.8, 2.4, 3, 0.2),
      getLandmarkMat('tv', 0x5fa8ff)
    );
    tvBody.position.y = 0.9;
    const tvTower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.2, 2.0, 10),
      getLandmarkMat('tv', 0xff5a5f)
    );
    tvTower.position.set(0, 2.6, 0);
    const tvBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 12),
      getLandmarkMat('tv', 0xffffff)
    );
    tvBall.position.set(0, 3.6, 0);
    const tvWin = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.7, 1.4, 2, 0.03), windowMat);
    tvWin.position.set(-1.05, 1.0, 0);
    tv.add(tvBody, tvTower, tvBall, tvWin);
    registerLandmark('tv', '📺 市民電視台', tv, 0x4da6ff, 4.4);

    // 6. 幸福車站廣場 (Station) - East South: clock hands + windows
    const station = new THREE.Group();
    station.position.set(6.2, 0, 4.0);
    const stnBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.4, 1.3, 2.8, 3, 0.18),
      getLandmarkMat('station', 0xffffff)
    );
    stnBody.position.y = 0.65;
    const stnRoof = new THREE.Mesh(
      new RoundedBoxGeometry(2.7, 0.35, 3.1, 3, 0.14),
      getLandmarkMat('station', 0x4da6ff)
    );
    stnRoof.position.y = 1.45;
    const stnClock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.14, 16),
      getLandmarkMat('station', 0xfff9f0)
    );
    stnClock.rotation.z = Math.PI / 2;
    stnClock.position.set(-1.22, 1.02, 0);
    const stnHand1 = new THREE.Mesh(
      new RoundedBoxGeometry(0.04, 0.14, 0.04, 1, 0.01),
      getLandmarkMat('station', 0x3d2c2e)
    );
    stnHand1.position.set(-1.3, 1.08, 0);
    const stnHand2 = new THREE.Mesh(
      new RoundedBoxGeometry(0.04, 0.04, 0.18, 1, 0.01),
      getLandmarkMat('station', 0x4da6ff)
    );
    stnHand2.position.set(-1.3, 1.02, -0.07);
    station.add(stnBody, stnRoof, stnClock, stnHand1, stnHand2);
    for (const wz of [-0.82, 0.82]) {
      const win = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.45, 0.5, 1, 0.02), windowMat);
      win.position.set(-1.2, 0.65, wz);
      station.add(win);
    }
    registerLandmark('station', '🚆 幸福車站廣場', station, 0x4da6ff, 2.8);

    // 7. 競選總部 (HQ) - South West Corner: giant 3D clay bubble-tea cup + flag
    const hq = new THREE.Group();
    hq.position.set(-4.5, 0, 10.5);
    const hqBody = new THREE.Mesh(
      new RoundedBoxGeometry(2.8, 1.55, 2.3, 3, 0.2),
      getLandmarkMat('hq', 0xff9eb5)
    );
    hqBody.position.y = 0.78;
    const hqSign = new THREE.Mesh(
      new RoundedBoxGeometry(1.9, 0.55, 0.26, 2, 0.1),
      getLandmarkMat('hq', 0xfff9f0)
    );
    hqSign.position.set(0, 1.72, -0.75);
    // Giant 3D clay bubble-tea cup on roof
    const bobaCup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.3, 0.85, 16),
      getLandmarkMat('hq', 0xf6d4a8)
    );
    bobaCup.position.set(0.55, 1.98, 0.25);
    const bobaLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.1, 16),
      getLandmarkMat('hq', 0xff77a9)
    );
    bobaLid.position.set(0.55, 2.42, 0.25);
    const bobaStraw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10),
      getLandmarkMat('hq', 0x3d2c2e)
    );
    bobaStraw.position.set(0.62, 2.65, 0.28);
    bobaStraw.rotation.z = -0.18;
    // Campaign flag
    const hqPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8),
      getLandmarkMat('hq', 0xffffff)
    );
    hqPole.position.set(-0.85, 2.1, 0.3);
    const hqFlag = new THREE.Mesh(
      new RoundedBoxGeometry(0.65, 0.4, 0.06, 2, 0.02),
      getLandmarkMat('hq', 0xffd15c)
    );
    hqFlag.position.set(-0.5, 2.48, 0.3);
    hq.add(hqBody, hqSign, bobaCup, bobaLid, bobaStraw, hqPole, hqFlag);
    registerLandmark('hq', '🧋 競選總部', hq, 0xff77a9, 3.2);

    // 8. 宣傳車掃街停靠站 (Street) - South East Corner
    const streetStation = new THREE.Group();
    streetStation.position.set(4.5, 0, 10.5);
    const stBase = new THREE.Mesh(
      new RoundedBoxGeometry(2.7, 0.38, 2.1, 3, 0.12),
      getLandmarkMat('street', 0xffd15c)
    );
    stBase.position.y = 0.19;
    const stArch = new THREE.Mesh(
      new RoundedBoxGeometry(2.3, 1.5, 0.34, 3, 0.12),
      getLandmarkMat('street', 0x4da6ff)
    );
    stArch.position.set(0, 0.95, 0);
    streetStation.add(stBase, stArch);
    registerLandmark('street', '🚐 宣傳車掃街', streetStation, 0x4da6ff, 2.8);

    // Animated 3D Clay Campaign Sound Truck (wheels + windshield + candidate banner)
    const truck = new THREE.Group();
    const truckBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.95, 0.58, 1.45, 3, 0.14),
      clayMat(0xff7e47)
    );
    truckBody.position.y = 0.46;
    truckBody.castShadow = true;
    const truckCab = new THREE.Mesh(
      new RoundedBoxGeometry(0.82, 0.44, 0.54, 3, 0.12),
      clayMat(0xffffff)
    );
    truckCab.position.set(0, 0.5, 0.48);
    const truckWindshield = new THREE.Mesh(
      new RoundedBoxGeometry(0.7, 0.24, 0.08, 2, 0.02),
      clayMat(0x2e4a62, 0.2)
    );
    truckWindshield.position.set(0, 0.55, 0.74);
    const truckBanner = new THREE.Mesh(
      new RoundedBoxGeometry(1.04, 0.36, 0.9, 2, 0.05),
      clayMat(0xffd15c)
    );
    truckBanner.position.set(0, 0.88, -0.15);
    const speaker = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 12), clayMat(0xff5a5f));
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(0, 0.98, 0.45);
    truck.add(truckBody, truckCab, truckWindshield, truckBanner, speaker);

    const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12);
    const wheelMat = clayMat(0x2c2936, 0.7);
    for (const wx of [-0.46, 0.46]) {
      for (const wz of [-0.46, 0.46]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.18, wz);
        truck.add(w);
      }
    }
    scene.add(truck);

    // Animated 3D Clay Electric City Bus (wheels + windshield)
    const bus = new THREE.Group();
    const busBody = new THREE.Mesh(
      new RoundedBoxGeometry(0.92, 0.65, 1.9, 3, 0.15),
      clayMat(0x52c47c)
    );
    busBody.position.y = 0.48;
    busBody.castShadow = true;
    const busWindshield = new THREE.Mesh(
      new RoundedBoxGeometry(0.76, 0.28, 0.08, 2, 0.02),
      clayMat(0x2e4a62, 0.2)
    );
    busWindshield.position.set(0, 0.56, 0.94);
    bus.add(busBody, busWindshield);
    for (const wx of [-0.44, 0.44]) {
      for (const wz of [-0.6, 0.6]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.18, wz);
        bus.add(w);
      }
    }
    scene.add(bus);

    // 8 Bobbing/Walking 3D Clay Citizens along sidewalks
    const citizens: Citizen[] = [];
    const citizenSpecs: Array<[number, number, number, number, number]> = [
      [-6.5, -5.8, -6.5, -2.5, 0xff9eb5],
      [6.5, -5.8, 6.5, -2.5, 0x5fa8ff],
      [-6.5, 2.5, -6.5, 5.8, 0xffd15c],
      [6.5, 2.5, 6.5, 5.8, 0x52c47c],
      [-5.5, -9.0, -2.5, -9.0, 0xff7e47],
      [2.5, -9.0, 5.5, -9.0, 0xb388ff],
      [-5.5, 9.0, -2.5, 9.0, 0x4da6ff],
      [2.5, 9.0, 5.5, 9.0, 0xff5a5f],
    ];
    for (let i = 0; i < citizenSpecs.length; i++) {
      const [sx, sz, ex, ez, col] = citizenSpecs[i];
      const cg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.14, 0.22, 6, 10),
        clayMat(col)
      );
      body.position.y = 0.24;
      body.castShadow = true;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 10),
        clayMat(0xfad3b8)
      );
      head.position.y = 0.52;
      head.castShadow = true;
      cg.add(body, head);
      cg.position.set(sx, 0, sz);
      scene.add(cg);
      citizens.push({
        group: cg,
        startX: sx,
        startZ: sz,
        endX: ex,
        endZ: ez,
        speed: 0.35 + (i % 3) * 0.08,
        phase: i * 0.9,
      });
    }

    // Night Lanterns + PointLights + Glow Halos (always created, toggled in-place via isNight)
    const lanternLights: THREE.PointLight[] = [];
    const lanternBulbs: THREE.MeshBasicMaterial[] = [];
    const lanternHalos: THREE.MeshBasicMaterial[] = [];

    const lanternPositions: Array<[number, number]> = [
      [-8.0, -7.5],
      [8.0, -7.5],
      [-8.0, 7.5],
      [8.0, 7.5],
      [0, -7.5],
      [0, 7.5],
    ];
    for (const [lx, lz] of lanternPositions) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 1.55, 8),
        clayMat(0x3d354b)
      );
      post.position.set(lx, 0.78, lz);
      scene.add(post);

      const bulbMat = new THREE.MeshBasicMaterial({
        color: initialNight ? 0xffc857 : 0xfff5d6,
      });
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), bulbMat);
      lantern.position.set(lx, 1.65, lz);
      scene.add(lantern);
      lanternBulbs.push(bulbMat);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffc857,
        transparent: true,
        opacity: initialNight ? 0.28 : 0,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 12), haloMat);
      halo.position.set(lx, 1.65, lz);
      scene.add(halo);
      lanternHalos.push(haloMat);
    }

    // 3 Warm PointLights (night market + north/south intersections)
    const pointLightCoords: Array<[number, number, number]> = [
      [-10.2, 2.2, 4.0],
      [-8.0, 2.2, -7.5],
      [8.0, 2.2, 7.5],
    ];
    for (const [px, py, pz] of pointLightCoords) {
      const pl = new THREE.PointLight(0xffb84d, initialNight ? 2.2 : 0, 11, 1.6);
      pl.position.set(px, py, pz);
      scene.add(pl);
      lanternLights.push(pl);
    }

    dayNightRefs.current = {
      hemi,
      sun,
      rim,
      fog,
      islandMat,
      windowMat,
      lanternLights,
      lanternBulbs,
      lanternHalos,
    };

    // Pooled 3D Confetti / Star Particle System (48 particles)
    const particles: Particle[] = [];
    const particleColors = [0xffd15c, 0xff77a9, 0x52c47c, 0x4da6ff, 0xff7e47];
    const starGeo = new THREE.OctahedronGeometry(0.14, 0);
    const chipGeo = new THREE.BoxGeometry(0.16, 0.06, 0.16);
    for (let i = 0; i < 48; i++) {
      const pMat = new THREE.MeshBasicMaterial({
        color: particleColors[i % particleColors.length],
        transparent: true,
        opacity: 1,
      });
      const pMesh = new THREE.Mesh(i % 2 === 0 ? starGeo : chipGeo, pMat);
      pMesh.visible = false;
      scene.add(pMesh);
      particles.push({
        mesh: pMesh,
        mat: pMat,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 1.1,
        active: false,
      });
    }

    const spawnBurst = (origin = new THREE.Vector3(0, 2.2, 0), count = 18) => {
      let spawned = 0;
      for (const p of particles) {
        if (p.active) continue;
        p.active = true;
        p.life = 0;
        p.maxLife = 0.85 + Math.random() * 0.45;
        p.mesh.position.copy(origin);
        p.mesh.position.y += 1.2;
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
        p.mat.opacity = 1;
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.2 + Math.random() * 3.0;
        p.vel.set(
          Math.cos(angle) * speed,
          4.2 + Math.random() * 3.5,
          Math.sin(angle) * speed
        );
        p.rotVel.set(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        );
        spawned++;
        if (spawned >= count) break;
      }
    };
    spawnBurstFnRef.current = spawnBurst;

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitLandmark = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        return hits[0].object.userData as { landmarkId: LandmarkId; label: string };
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 8) return;
      const hit = getHitLandmark(e.clientX, e.clientY);
      if (hit?.landmarkId) {
        const pos = landmarkPosMap.get(hit.landmarkId);
        if (pos) spawnBurst(pos, 16);
        onSelectRef.current(hit.landmarkId);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHitLandmark(e.clientX, e.clientY);
      hoveredId = hit ? hit.landmarkId : null;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredName(hit ? hit.label : null);
    };

    const handlePointerLeave = () => {
      hoveredId = null;
      renderer.domElement.style.cursor = 'grab';
      setHoveredName(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);

    // ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    // Animation loop with visibilitychange pause & WebGL context loss handling
    let animId = 0;
    let isPaused = document.hidden;
    let isContextLost = false;
    let elapsedTime = 0;
    let lastTime = performance.now();
    const tempVec = new THREE.Vector3();
    const hoverEmissive = new THREE.Color(0xffe3a3);

    const tick = (now: number) => {
      if (isPaused || isContextLost) return;
      animId = requestAnimationFrame(tick);

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);
      elapsedTime += dt;
      const t = elapsedTime;

      // Smooth camera reset
      if (cameraResetting) {
        const alpha = Math.min(1, dt * 6);
        camera.position.lerp(DEFAULT_CAMERA_POS, alpha);
        controls.target.lerp(DEFAULT_CAMERA_TARGET, alpha);
        if (
          camera.position.distanceTo(DEFAULT_CAMERA_POS) < 0.05 &&
          controls.target.distanceTo(DEFAULT_CAMERA_TARGET) < 0.02
        ) {
          camera.position.copy(DEFAULT_CAMERA_POS);
          controls.target.copy(DEFAULT_CAMERA_TARGET);
          cameraResetting = false;
        }
      }

      // Campaign Truck outer loop [-8..8] x [-7.5..7.5] with smooth corner rotation
      const loopProgress = (t * 0.09) % 1;
      const side = Math.floor(loopProgress * 4);
      const local = (loopProgress * 4) % 1;
      let targetYaw = 0;
      if (side === 0) {
        truck.position.set(-8.0 + local * 16.0, 0.08, -7.5);
        targetYaw = Math.PI / 2;
      } else if (side === 1) {
        truck.position.set(8.0, 0.08, -7.5 + local * 15.0);
        targetYaw = 0;
      } else if (side === 2) {
        truck.position.set(8.0 - local * 16.0, 0.08, 7.5);
        targetYaw = -Math.PI / 2;
      } else {
        truck.position.set(-8.0, 0.08, 7.5 - local * 15.0);
        targetYaw = Math.PI;
      }
      truck.rotation.y = lerpAngle(truck.rotation.y, targetYaw, Math.min(1, dt * 10));
      speaker.scale.setScalar(1 + Math.sin(t * 8) * 0.08);

      // Electric Bus along central avenue
      const busZ = Math.sin(t * 0.6) * 6.2;
      bus.position.set(0, 0.08, busZ);
      const busTargetYaw = Math.cos(t * 0.6) >= 0 ? 0 : Math.PI;
      bus.rotation.y = lerpAngle(bus.rotation.y, busTargetYaw, Math.min(1, dt * 10));

      // Gentle river shimmer
      river.position.y = 0.02 + Math.sin(t * 1.8) * 0.012;
      for (const r of riverRipples) {
        const offset = ((t * r.speed) % 3.0) - 1.5;
        r.mesh.position.z = r.baseZ + offset;
        r.mesh.scale.x = 0.85 + Math.sin(t * 2.5 + r.baseZ) * 0.2;
      }

      // Citizens bobbing & walking
      for (const c of citizens) {
        const walkT = (Math.sin(t * c.speed + c.phase) + 1) * 0.5;
        c.group.position.x = c.startX + (c.endX - c.startX) * walkT;
        c.group.position.z = c.startZ + (c.endZ - c.startZ) * walkT;
        c.group.position.y = Math.abs(Math.sin(t * 5.5 + c.phase)) * 0.08;
      }

      // Landmarks: hover scale, isolated emissive tint, pulsing ground ring, visited badge
      for (const lm of landmarks) {
        const isHovered = hoveredId === lm.id;
        const visited = visitedRef.current.includes(lm.id);

        const targetScale = isHovered ? 1.06 : 1.0;
        lm.group.scale.lerp(tempVec.set(targetScale, targetScale, targetScale), Math.min(1, dt * 10));

        const targetEmissive = isHovered ? 0.25 : 0;
        for (const mat of lm.materials) {
          mat.emissive.copy(hoverEmissive);
          mat.emissiveIntensity += (targetEmissive - mat.emissiveIntensity) * Math.min(1, dt * 12);
        }

        // Pin animation
        lm.pin.position.y = lm.pinBaseY + Math.sin(t * 2.6 + lm.pinBaseY) * 0.2;
        lm.pin.rotation.y = t * 1.4;
        lm.pin.scale.setScalar(visited ? 0.52 : isHovered ? 1.18 : 1);

        // Visited badge
        lm.visitedBadge.visible = visited;
        if (visited) {
          lm.visitedBadge.position.y = lm.pinBaseY - 0.65 + Math.sin(t * 3.0 + lm.pinBaseY) * 0.1;
          lm.visitedBadge.rotation.y = Math.sin(t * 1.5) * 0.25;
        }

        // Pulsing ground ring
        if (isHovered) {
          lm.ring.visible = true;
          const pulse = 1 + Math.sin(t * 5.0) * 0.07;
          lm.ring.scale.setScalar(pulse);
          lm.ringMat.opacity = 0.78;
        } else if (!visited) {
          lm.ring.visible = true;
          const pulse = 1 + Math.sin(t * 2.6 + lm.pinBaseY) * 0.05;
          lm.ring.scale.setScalar(pulse);
          lm.ringMat.opacity = 0.32;
        } else {
          lm.ring.visible = false;
        }
      }

      // Confetti / star particles
      for (const p of particles) {
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          p.mesh.visible = false;
          continue;
        }
        p.vel.y -= 9.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.rotation.x += p.rotVel.x * dt;
        p.mesh.rotation.y += p.rotVel.y * dt;
        p.mesh.rotation.z += p.rotVel.z * dt;
        const ratio = 1 - p.life / p.maxLife;
        p.mat.opacity = ratio;
        p.mesh.scale.setScalar(Math.max(0.15, ratio));
      }

      controls.update();
      renderer.render(scene, camera);
    };

    const startLoop = () => {
      if (!isPaused && !isContextLost) {
        lastTime = performance.now();
        cancelAnimationFrame(animId);
        animId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      isPaused = document.hidden;
      if (isPaused) {
        cancelAnimationFrame(animId);
      } else {
        startLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      cancelAnimationFrame(animId);
      setContextLost(true);
    };
    const handleContextRestored = () => {
      isContextLost = false;
      setContextLost(false);
      startLoop();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    startLoop();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.removeEventListener('start', handleControlStart);
      controls.dispose();
      resetCameraFnRef.current = null;
      spawnBurstFnRef.current = null;
      dayNightRefs.current = null;

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (!mat) continue;
            const stdMat = mat as THREE.MeshStandardMaterial;
            stdMat.map?.dispose();
            stdMat.bumpMap?.dispose();
            stdMat.roughnessMap?.dispose();
            stdMat.metalnessMap?.dispose();
            stdMat.normalMap?.dispose();
            stdMat.emissiveMap?.dispose();
            stdMat.alphaMap?.dispose();
            mat.dispose();
          }
        }
      });

      staticMatCache.clear();
      landmarkMatCaches.clear();
      bumpTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // In-place day/night update without tearing down the WebGL scene
  useEffect(() => {
    const refs = dayNightRefs.current;
    if (!refs) return;

    refs.hemi.color.setHex(isNight ? 0x8ea6ff : 0xfff8eb);
    refs.hemi.groundColor.setHex(isNight ? 0x2a2540 : 0xd9c2a3);
    refs.hemi.intensity = isNight ? 0.82 : 1.15;

    refs.sun.color.setHex(isNight ? 0xffd27d : 0xfff3d6);
    refs.sun.intensity = isNight ? 0.92 : 1.45;

    refs.rim.color.setHex(isNight ? 0x6b8cff : 0xb8e2ff);
    refs.rim.intensity = isNight ? 0.72 : 0.55;

    refs.fog.color.setHex(isNight ? 0x1d2342 : 0xdff2ff);
    refs.fog.density = isNight ? 0.014 : 0.0085;

    refs.islandMat.color.setHex(isNight ? 0x467352 : 0x7fd88d);

    refs.windowMat.color.setHex(isNight ? 0xffe49e : 0xaad8ff);
    refs.windowMat.emissiveIntensity = isNight ? 0.85 : 0.05;

    for (const pl of refs.lanternLights) {
      pl.intensity = isNight ? 2.2 : 0;
    }
    for (const bulb of refs.lanternBulbs) {
      bulb.color.setHex(isNight ? 0xffc857 : 0xfff5d6);
    }
    for (const halo of refs.lanternHalos) {
      halo.opacity = isNight ? 0.28 : 0;
    }
  }, [isNight]);

  // Trigger celebratory 3D particle burst only when celebrationTick increments
  useEffect(() => {
    if (celebrationTick > prevCelebrationTickRef.current) {
      spawnBurstFnRef.current?.(new THREE.Vector3(-4.5, 2.0, 10.5), 18);
      spawnBurstFnRef.current?.(new THREE.Vector3(0, 2.2, 0), 18);
    }
    prevCelebrationTickRef.current = celebrationTick;
  }, [celebrationTick]);

  if (webglError) {
    return (
      <div
        className="city-viewport"
        style={{ display: 'grid', placeItems: 'center', padding: '2rem', textAlign: 'center' }}
      >
        <div>
          <p style={{ fontWeight: 900, fontSize: '1.2rem' }}>🏙️ 寶島幸福市 3D 地圖</p>
          <p>請從右側行程清單選擇要前往拜票的地點喔！</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`city-viewport ${isNight ? 'city-viewport--night' : ''}`}
      aria-label="寶島幸福市 3D 黏土互動地圖，可拖曳旋轉並點擊 8 大地標進行拜票"
    >
      <button
        type="button"
        className="clay-btn clay-btn--cream"
        onClick={handleResetCamera}
        aria-label="重置 3D 城市視角"
        style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          zIndex: 5,
          minHeight: '44px',
          padding: '0.45rem 0.9rem',
          fontSize: '0.85rem',
        }}
      >
        🔄 重置視角
      </button>

      {contextLost && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 10,
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(255, 249, 240, 0.92)',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <div>
            <p style={{ fontWeight: 900, fontSize: '1.15rem', marginBottom: '0.4rem' }}>
              🏙️ 3D 畫面暫時休息中
            </p>
            <p>請稍候恢復，或直接從右側行程清單選擇拜票地點！</p>
          </div>
        </div>
      )}

      <div className="city-overlay-hint">
        {hoveredName
          ? `點擊前往：${hoveredName}`
          : '🖱️ 拖曳旋轉・滾輪縮放 3D 黏土城市（8 大地標可點擊）'}
      </div>
    </div>
  );
};
