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
  tex.repeat.set(4, 4);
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
    const height = container.clientHeight || 460;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.set(19, 17, 21);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 5.5;
    controls.minDistance = 13;
    controls.maxDistance = 36;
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
      isNight ? 0.8 : 1.15
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(isNight ? 0xffd27d : 0xfff3d6, isNight ? 0.9 : 1.45);
    sun.position.set(14, 24, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 65;
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    scene.add(sun);

    // Expanded 28x28 Clay Island
    const island = new THREE.Mesh(
      new RoundedBoxGeometry(28, 1.5, 28, 4, 0.55),
      clayMat(isNight ? 0x467352 : 0x7fd88d, 0.8)
    );
    island.position.y = -0.75;
    island.receiveShadow = true;
    scene.add(island);

    // Blue Clay River on the East Side + Cute Arch Bridge
    const river = new THREE.Mesh(
      new RoundedBoxGeometry(2.6, 0.16, 26, 2, 0.08),
      clayMat(0x5ec8ff, 0.3)
    );
    river.position.set(10.8, 0.02, 0);
    scene.add(river);

    const bridge = new THREE.Mesh(
      new RoundedBoxGeometry(3.4, 0.45, 2.2, 3, 0.15),
      clayMat(0xff9e64)
    );
    bridge.position.set(10.8, 0.25, 0);
    bridge.castShadow = true;
    scene.add(bridge);

    // Expanded Multi-Block Road Network
    const roadMat = clayMat(0x6b6770, 0.85);
    const roadSegments: Array<[number, number, number, number]> = [
      // Outer Ring Road (-8..8)
      [0, -7.5, 17.6, 1.6],
      [0, 7.5, 17.6, 1.6],
      [-8.0, 0, 1.6, 16.4],
      [8.0, 0, 1.6, 16.4],
      // Cross Avenues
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

    // Helper: Cute Clay Trees & Surrounding Taiwanese Houses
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
      house.add(body, roof);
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
        new THREE.OctahedronGeometry(0.42, 1),
        clayMat(pinColor, 0.4)
      );
      pin.position.set(group.position.x, pinHeight, group.position.z);
      pin.userData = { landmarkId: id, label };
      interactiveMeshes.push(pin);
      scene.add(pin);
      pinMeshes.push({ id, mesh: pin, baseY: pinHeight });
    };

    // 1. 傳統早市 (Market) - North West
    const market = new THREE.Group();
    market.position.set(-4.5, 0, -10.5);
    const mBase = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.3, 2.1, 3, 0.16), clayMat(0xfff1d6));
    mBase.position.y = 0.65;
    const mRoof1 = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.38, 1.2, 3, 0.1), clayMat(0xff6b57));
    mRoof1.position.set(0, 1.45, -0.5);
    const mRoof2 = new THREE.Mesh(new RoundedBoxGeometry(3.3, 0.38, 1.2, 3, 0.1), clayMat(0xffffff));
    mRoof2.position.set(0, 1.45, 0.5);
    market.add(mBase, mRoof1, mRoof2);
    registerLandmark('market', '🥬 傳統早市', market, 0xff7e47, 2.7);

    // 2. 媽祖廟口 (Temple) - North East
    const temple = new THREE.Group();
    temple.position.set(4.5, 0, -10.5);
    const tBody = new THREE.Mesh(new RoundedBoxGeometry(2.8, 1.5, 2.3, 3, 0.16), clayMat(0xd94f4f));
    tBody.position.y = 0.75;
    const tRoof = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.48, 2.8, 3, 0.18), clayMat(0xffbe3b));
    tRoof.position.y = 1.7;
    const tTop = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.38, 1.5, 3, 0.14), clayMat(0xff9f1c));
    tTop.position.y = 2.15;
    temple.add(tBody, tRoof, tTop);
    registerLandmark('temple', '🏯 媽祖廟口', temple, 0xffd15c, 3.2);

    // 3. 幸福國小 (School) - West
    const school = new THREE.Group();
    school.position.set(-10.8, 0, -3.5);
    const sBody = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.6, 3.4, 3, 0.18), clayMat(0xffe07d));
    sBody.position.y = 0.8;
    const sRoof = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.32, 3.6, 3, 0.1), clayMat(0xff7e47));
    sRoof.position.y = 1.7;
    const sClock = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 16), clayMat(0xffffff));
    sClock.rotation.z = Math.PI / 2;
    sClock.position.set(1.16, 1.2, 0);
    school.add(sBody, sRoof, sClock);
    registerLandmark('school', '🏫 幸福國小', school, 0x52c47c, 2.9);

    // 4. 寶島觀光夜市 (Night Market) - South West
    const nightMarket = new THREE.Group();
    nightMarket.position.set(-10.8, 0, 4.0);
    const nmBase = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.35, 3.6, 3, 0.14), clayMat(0x4a3b69));
    nmBase.position.y = 0.18;
    const nmStall1 = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.1, 1.3, 3, 0.12), clayMat(0xff5a5f));
    nmStall1.position.set(0, 0.85, -0.9);
    const nmStall2 = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.1, 1.3, 3, 0.12), clayMat(0xffd15c));
    nmStall2.position.set(0, 0.85, 0.9);
    nightMarket.add(nmBase, nmStall1, nmStall2);
    registerLandmark('nightmarket', '🏮 寶島觀光夜市', nightMarket, 0xff5a5f, 2.6);

    // 5. 市民電視台 (TV) - East
    const tv = new THREE.Group();
    tv.position.set(6.2, 0, -4.0);
    const tvBody = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.8, 2.4, 3, 0.2), clayMat(0x5fa8ff));
    tvBody.position.y = 0.9;
    const tvTower = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.2, 2.0, 10), clayMat(0xff5a5f));
    tvTower.position.set(0, 2.6, 0);
    const tvBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), clayMat(0xffffff));
    tvBall.position.set(0, 3.6, 0);
    tv.add(tvBody, tvTower, tvBall);
    registerLandmark('tv', '📺 市民電視台', tv, 0x4da6ff, 4.4);

    // 6. 幸福車站廣場 (Station) - East South
    const station = new THREE.Group();
    station.position.set(6.2, 0, 4.0);
    const stnBody = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.3, 2.8, 3, 0.18), clayMat(0xffffff));
    stnBody.position.y = 0.65;
    const stnRoof = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.35, 3.1, 3, 0.14), clayMat(0x4da6ff));
    stnRoof.position.y = 1.45;
    station.add(stnBody, stnRoof);
    registerLandmark('station', '🚆 幸福車站廣場', station, 0x4da6ff, 2.7);

    // 7. 競選總部 (HQ) - South West Corner
    const hq = new THREE.Group();
    hq.position.set(-4.5, 0, 10.5);
    const hqBody = new THREE.Mesh(new RoundedBoxGeometry(2.8, 1.55, 2.3, 3, 0.2), clayMat(0xff9eb5));
    hqBody.position.y = 0.78;
    const hqSign = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.6, 0.28, 2, 0.1), clayMat(0xfff9f0));
    hqSign.position.set(0, 1.75, -0.75);
    hq.add(hqBody, hqSign);
    registerLandmark('hq', '🧋 競選總部', hq, 0xff77a9, 3.0);

    // 8. 宣傳車掃街停靠站 (Street) - South East Corner
    const streetStation = new THREE.Group();
    streetStation.position.set(4.5, 0, 10.5);
    const stBase = new THREE.Mesh(new RoundedBoxGeometry(2.7, 0.38, 2.1, 3, 0.12), clayMat(0xffd15c));
    stBase.position.y = 0.19;
    const stArch = new THREE.Mesh(new RoundedBoxGeometry(2.3, 1.5, 0.34, 3, 0.12), clayMat(0x4da6ff));
    stArch.position.set(0, 0.95, 0);
    streetStation.add(stBase, stArch);
    registerLandmark('street', '🚐 宣傳車掃街', streetStation, 0x4da6ff, 2.8);

    // Animated 3D Clay Campaign Sound Truck (outer loop)
    const truck = new THREE.Group();
    const truckBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.6, 1.45, 3, 0.14), clayMat(0xff7e47));
    truckBody.position.y = 0.42;
    truckBody.castShadow = true;
    const truckCab = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.44, 0.54, 3, 0.12), clayMat(0xffffff));
    truckCab.position.set(0, 0.48, 0.48);
    const speaker = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.4, 12), clayMat(0xffd15c));
    speaker.rotation.x = Math.PI / 2;
    speaker.position.set(0, 0.88, 0.1);
    truck.add(truckBody, truckCab, speaker);
    scene.add(truck);

    // Animated 3D Clay Electric City Bus (central avenue)
    const bus = new THREE.Group();
    const busBody = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.65, 1.9, 3, 0.15), clayMat(0x52c47c));
    busBody.position.y = 0.44;
    busBody.castShadow = true;
    bus.add(busBody);
    scene.add(bus);

    // Night Lanterns when isNight
    if (isNight) {
      const lanternPositions: Array<[number, number]> = [
        [-8.0, -7.5],
        [8.0, -7.5],
        [-8.0, 7.5],
        [8.0, 7.5],
        [0, -7.5],
        [0, 7.5],
      ];
      for (const [lx, lz] of lanternPositions) {
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 12, 12),
          new THREE.MeshBasicMaterial({ color: 0xffc857 })
        );
        lantern.position.set(lx, 1.7, lz);
        scene.add(lantern);
      }
    }

    // Raycasting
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
      if (dist > 8) return;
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
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Campaign Truck outer loop [-8..8] x [-7.5..7.5]
      const loopProgress = (t * 0.09) % 1;
      const side = Math.floor(loopProgress * 4);
      const local = (loopProgress * 4) % 1;
      if (side === 0) {
        truck.position.set(-8.0 + local * 16.0, 0.1, -7.5);
        truck.rotation.y = Math.PI / 2;
      } else if (side === 1) {
        truck.position.set(8.0, 0.1, -7.5 + local * 15.0);
        truck.rotation.y = 0;
      } else if (side === 2) {
        truck.position.set(8.0 - local * 16.0, 0.1, 7.5);
        truck.rotation.y = -Math.PI / 2;
      } else {
        truck.position.set(-8.0, 0.1, 7.5 - local * 15.0);
        truck.rotation.y = Math.PI;
      }
      speaker.scale.setScalar(1 + Math.sin(t * 8) * 0.08);

      // Electric Bus along central avenue
      const busZ = Math.sin(t * 0.6) * 6.2;
      bus.position.set(0, 0.1, busZ);
      bus.rotation.y = Math.cos(t * 0.6) >= 0 ? 0 : Math.PI;

      // Pins
      for (const p of pinMeshes) {
        const visited = visitedRef.current.includes(p.id);
        p.mesh.position.y = p.baseY + Math.sin(t * 2.6 + p.baseY) * 0.2;
        p.mesh.rotation.y = t * 1.4;
        p.mesh.scale.setScalar(visited ? 0.52 : 1);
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
      aria-label="寶島幸福市 3D 黏土互動地圖，可拖曳旋轉並點擊 8 大地標進行拜票"
    >
      <div className="city-overlay-hint">
        {hoveredName
          ? `點擊前往：${hoveredName}`
          : '🖱️ 拖曳旋轉・滾輪縮放 3D 黏土城市（8 大地標可點擊）'}
      </div>
    </div>
  );
};
