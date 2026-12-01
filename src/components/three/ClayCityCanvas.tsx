import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { LandmarkId } from '../../game/types';

interface ClayCityCanvasProps {
  isNight: boolean;
  visitedToday: LandmarkId[];
  onSelectLandmark: (id: LandmarkId) => void;
}

function createClayBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const v = Math.floor(110 + Math.random() * 36);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.random() * 2 + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export const ClayCityCanvas: React.FC<ClayCityCanvasProps> = ({
  isNight,
  visitedToday,
  onSelectLandmark,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectLandmark);
  onSelectRef.current = onSelectLandmark;

  const visitedRef = useRef<LandmarkId[]>(visitedToday);
  visitedRef.current = visitedToday;

  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [webglError, setWebglError] = useState(false);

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
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(13, 12, 14);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 5;
    controls.minDistance = 10;
    controls.maxDistance = 24;
    controls.enablePan = false;

    const bumpTex = createClayBumpTexture();
    const clayMat = (color: number, roughness = 0.72) =>
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness: 0.03,
        bumpMap: bumpTex,
        bumpScale: 0.04,
      });

    // Lighting
    const hemi = new THREE.HemisphereLight(
      isNight ? 0x8ea6ff : 0xfff8eb,
      isNight ? 0x2a2540 : 0xd9c2a3,
      isNight ? 0.75 : 1.15
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(isNight ? 0xffd27d : 0xfff3d6, isNight ? 0.85 : 1.45);
    sun.position.set(10, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 45;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    scene.add(sun);

    // Base Clay Island
    const island = new THREE.Mesh(
      new RoundedBoxGeometry(16.5, 1.2, 16.5, 4, 0.45),
      clayMat(isNight ? 0x4b7856 : 0x7fd88d, 0.8)
    );
    island.position.y = -0.6;
    island.receiveShadow = true;
    scene.add(island);

    // Clay Road Loop
    const roadMat = clayMat(0x6b6770, 0.85);
    const roadSegments: Array<[number, number, number, number]> = [
      [0, -4.5, 10.6, 1.4],
      [0, 4.5, 10.6, 1.4],
      [-4.6, 0, 1.4, 9.2],
      [4.6, 0, 1.4, 9.2],
    ];
    for (const [x, z, w, d] of roadSegments) {
      const seg = new THREE.Mesh(new RoundedBoxGeometry(w, 0.14, d, 2, 0.05), roadMat);
      seg.position.set(x, 0.05, z);
      seg.receiveShadow = true;
      scene.add(seg);
    }

    // Center Mini Park
    const parkPond = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.6, 0.14, 24),
      clayMat(0x5ec8ff, 0.35)
    );
    parkPond.position.set(0, 0.06, 0);
    scene.add(parkPond);

    const addClayTree = (x: number, z: number, scale = 1) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16 * scale, 0.22 * scale, 0.8 * scale, 10),
        clayMat(0x8d5b4c)
      );
      trunk.position.y = 0.4 * scale;
      trunk.castShadow = true;
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.65 * scale, 14, 12),
        clayMat(0x52c47c)
      );
      crown.position.y = 1.05 * scale;
      crown.castShadow = true;
      tree.add(trunk, crown);
      tree.position.set(x, 0, z);
      scene.add(tree);
    };

    addClayTree(-1.8, -1.8, 0.9);
    addClayTree(1.9, -1.5, 1.05);
    addClayTree(-1.7, 1.8, 1.0);
    addClayTree(1.8, 1.9, 0.85);
    addClayTree(-6.7, -6.2, 1.1);
    addClayTree(6.8, 6.2, 1.15);

    // Interactive Landmark Groups
    const interactiveMeshes: THREE.Object3D[] = [];
    const pinMeshes: Array<{ id: LandmarkId; mesh: THREE.Mesh; baseY: number }> = [];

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

      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 1),
        clayMat(pinColor, 0.4)
      );
      pin.position.set(group.position.x, pinHeight, group.position.z);
      pin.userData = { landmarkId: id, label };
      interactiveMeshes.push(pin);
      scene.add(pin);
      pinMeshes.push({ id, mesh: pin, baseY: pinHeight });
    };

    // 1. 傳統早市 (Market)
    const market = new THREE.Group();
    market.position.set(-2.3, 0, -6.4);
    const mBase = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.2, 1.9, 3, 0.15), clayMat(0xfff1d6));
    mBase.position.y = 0.6;
    const mRoof1 = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.35, 1.1, 3, 0.1), clayMat(0xff6b57));
    mRoof1.position.set(0, 1.35, -0.45);
    const mRoof2 = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.35, 1.1, 3, 0.1), clayMat(0xffffff));
    mRoof2.position.set(0, 1.35, 0.45);
    market.add(mBase, mRoof1, mRoof2);
    registerLandmark('market', '🥬 傳統早市', market, 0xff7e47, 2.5);

    // 2. 媽祖廟口 (Temple)
    const temple = new THREE.Group();
    temple.position.set(2.5, 0, -6.4);
    const tBody = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.4, 2.0, 3, 0.15), clayMat(0xd94f4f));
    tBody.position.y = 0.7;
    const tRoof = new THREE.Mesh(new RoundedBoxGeometry(3.1, 0.45, 2.5, 3, 0.18), clayMat(0xffbe3b));
    tRoof.position.y = 1.6;
    const tTop = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.35, 1.3, 3, 0.14), clayMat(0xff9f1c));
    tTop.position.y = 2.0;
    temple.add(tBody, tRoof, tTop);
    registerLandmark('temple', '🏯 媽祖廟口', temple, 0xffd15c, 3.0);

    // 3. 幸福國小 (School)
    const school = new THREE.Group();
    school.position.set(-6.5, 0, 0);
    const sBody = new THREE.Mesh(new RoundedBoxGeometry(2.0, 1.5, 3.0, 3, 0.18), clayMat(0xffe07d));
    sBody.position.y = 0.75;
    const sRoof = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.3, 3.2, 3, 0.1), clayMat(0xff7e47));
    sRoof.position.y = 1.6;
    const sClock = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), clayMat(0xffffff));
    sClock.rotation.z = Math.PI / 2;
    sClock.position.set(1.02, 1.15, 0);
    school.add(sBody, sRoof, sClock);
    registerLandmark('school', '🏫 幸福國小', school, 0x52c47c, 2.7);

    // 4. 市民電視台 (TV)
    const tv = new THREE.Group();
    tv.position.set(6.5, 0, 0);
    const tvBody = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.7, 2.4, 3, 0.2), clayMat(0x5fa8ff));
    tvBody.position.y = 0.85;
    const tvTower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 1.8, 10), clayMat(0xff5a5f));
    tvTower.position.set(0, 2.4, 0);
    const tvBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), clayMat(0xffffff));
    tvBall.position.set(0, 3.3, 0);
    tv.add(tvBody, tvTower, tvBall);
    registerLandmark('tv', '📺 市民電視台', tv, 0x4da6ff, 4.1);

    // 5. 競選總部 (HQ)
    const hq = new THREE.Group();
    hq.position.set(-2.3, 0, 6.4);
    const hqBody = new THREE.Mesh(new RoundedBoxGeometry(2.5, 1.45, 2.1, 3, 0.2), clayMat(0xff9eb5));
    hqBody.position.y = 0.72;
    const hqSign = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.55, 0.25, 2, 0.1), clayMat(0xfff9f0));
    hqSign.position.set(0, 1.65, -0.7);
    hq.add(hqBody, hqSign);
    registerLandmark('hq', '🧋 競選總部', hq, 0xff77a9, 2.8);

    // 6. 大街巷弄宣傳車停靠站 (Street)
    const streetStation = new THREE.Group();
    streetStation.position.set(2.5, 0, 6.4);
    const stBase = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.35, 1.9, 3, 0.12), clayMat(0xffd15c));
    stBase.position.y = 0.18;
    const stArch = new THREE.Mesh(new RoundedBoxGeometry(2.2, 1.4, 0.3, 3, 0.12), clayMat(0x4da6ff));
    stArch.position.set(0, 0.9, 0);
    streetStation.add(stBase, stArch);
    registerLandmark('street', '🚐 宣傳車掃街', streetStation, 0x4da6ff, 2.6);

    // Animated 3D Clay Campaign Truck driving around the road loop
    const truck = new THREE.Group();
    const truckBody = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.55, 1.35, 3, 0.14), clayMat(0xff7e47));
    truckBody.position.y = 0.38;
    truckBody.castShadow = true;
    const truckCab = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.4, 0.5, 3, 0.12), clayMat(0xffffff));
    truckCab.position.set(0, 0.45, 0.45);
    const speaker = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 12), clayMat(0xffd15c));
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(0, 0.82, 0.1);
    truck.add(truckBody, truckCab, speaker);
    scene.add(truck);

    // Night Lanterns when isNight
    if (isNight) {
      const lanternPositions: Array<[number, number]> = [
        [-4.6, -4.5],
        [4.6, -4.5],
        [-4.6, 4.5],
        [4.6, 4.5],
      ];
      for (const [lx, lz] of lanternPositions) {
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffc857 })
        );
        lantern.position.set(lx, 1.5, lz);
        scene.add(lantern);
      }
    }

    // Raycasting for Click & Hover
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitLandmark = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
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
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 8) return; // Was dragging camera
      const hit = getHitLandmark(e.clientX, e.clientY);
      if (hit?.landmarkId) {
        onSelectRef.current(hit.landmarkId);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const hit = getHitLandmark(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      setHoveredName(hit ? hit.label : null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Truck drives around rectangular loop [-4.6..4.6] x [-4.5..4.5]
      const loopProgress = (t * 0.11) % 1;
      const side = Math.floor(loopProgress * 4);
      const local = (loopProgress * 4) % 1;
      if (side === 0) {
        truck.position.set(-4.6 + local * 9.2, 0.1, -4.5);
        truck.rotation.y = Math.PI / 2;
      } else if (side === 1) {
        truck.position.set(4.6, 0.1, -4.5 + local * 9.0);
        truck.rotation.y = 0;
      } else if (side === 2) {
        truck.position.set(4.6 - local * 9.2, 0.1, 4.5);
        truck.rotation.y = -Math.PI / 2;
      } else {
        truck.position.set(-4.6, 0.1, 4.5 - local * 9.0);
        truck.rotation.y = Math.PI;
      }
      speaker.scale.setScalar(1 + Math.sin(t * 8) * 0.08);

      // Float & dim visited pins
      for (const p of pinMeshes) {
        const visited = visitedRef.current.includes(p.id);
        p.mesh.position.y = p.baseY + Math.sin(t * 2.6 + p.baseY) * 0.18;
        p.mesh.rotation.y = t * 1.4;
        p.mesh.scale.setScalar(visited ? 0.55 : 1);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isNight]);

  if (webglError) {
    return (
      <div className="city-viewport" style={{ display: 'grid', placeItems: 'center', padding: '2rem', textAlign: 'center' }}>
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
      aria-label="寶島幸福市 3D 黏土互動地圖，可拖曳旋轉並點擊建築物進行拜票"
    >
      <div className="city-overlay-hint">
        {hoveredName
          ? `點擊前往：${hoveredName}`
          : '🖱️ 拖曳旋轉 3D 黏土城市・點擊屋頂寶石或建築出發拜票'}
      </div>
    </div>
  );
};
