import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const portraitCache = new Map<string, string>();

function createClayBumpMap(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 750; i++) {
      const x = Math.random() * 128;
      const y = Math.random() * 128;
      const v = Math.floor(112 + Math.random() * 32);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(x, y, Math.random() * 1.8 + 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function renderClayPortrait(id: string): string | null {
  const cached = portraitCache.get(id);
  if (cached) return cached;
  if (typeof document === 'undefined') return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
  } catch {
    return null;
  }

  const size = 384;
  renderer.setSize(size, size);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  let bumpMap: THREE.CanvasTexture | null = null;

  try {
    const bgColors: Record<string, number> = {
      'hero-green': 0xe6f8ec,
      'hero-blue': 0xe6f2ff,
      'hero-pink': 0xffeaf2,
      'rival-rule': 0xedf2f8,
    };
    scene.background = new THREE.Color(bgColors[id] ?? 0xfff5e6);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
    camera.position.set(0, 0.35, 5.2);
    camera.lookAt(0, 0.2, 0);

    // Studio 3-point lighting
    const hemi = new THREE.HemisphereLight(0xfffaf0, 0xd8c3b0, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff2de, 1.6);
    keyLight.position.set(2.8, 3.8, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(512, 512);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeeff, 0.65);
    rimLight.position.set(-3.2, 2.2, -2.5);
    scene.add(rimLight);

    bumpMap = createClayBumpMap();
  const clay = (color: number, roughness = 0.68) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.02,
      bumpMap,
      bumpScale: 0.022,
    });

  const glossy = (color: number) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.18,
      metalness: 0.08,
    });

  const character = new THREE.Group();

  const skinMat = clay(0xfad3b8, 0.62);
  const cheekMat = clay(0xff8e9e, 0.72);
  const darkMat = clay(0x3a2a2c, 0.65);

  // Outfit color
  const outfitColors: Record<string, number> = {
    'hero-green': 0x52c47c,
    'hero-blue': 0x4da6ff,
    'hero-pink': 0xff77a9,
    'rival-rule': 0x4a6b8c,
  };
  const outfitColor = outfitColors[id] ?? 0x4da6ff;

  // Shoulders & Torso
  const torso = new THREE.Mesh(
    new RoundedBoxGeometry(1.75, 1.35, 1.05, 5, 0.42),
    clay(outfitColor)
  );
  torso.position.set(0, -1.05, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  character.add(torso);

  // White inner collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.36, 0.1, 10, 20),
    clay(0xffffff)
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, -0.45, 0.12);
  character.add(collar);

  // Campaign Sash for Heroes
  if (id.startsWith('hero-')) {
    const sash = new THREE.Mesh(
      new RoundedBoxGeometry(0.34, 1.55, 1.12, 3, 0.08),
      clay(0xffd15c)
    );
    sash.position.set(0.1, -1.02, 0.02);
    sash.rotation.z = -0.58;
    character.add(sash);
  }

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.45, 16), skinMat);
  neck.position.set(0, -0.35, 0);
  character.add(neck);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.86, 28, 24), skinMat);
  head.scale.set(1.04, 0.98, 0.96);
  head.position.set(0, 0.42, 0);
  head.castShadow = true;
  head.receiveShadow = true;
  character.add(head);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 14), skinMat);
    ear.position.set(side * 0.88, 0.36, -0.02);
    character.add(ear);
  }

  // Eyes + Specular Highlights
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), glossy(0x2b1e20));
    eye.position.set(side * 0.31, 0.44, 0.77);
    character.add(eye);

    const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glossy(0xffffff));
    sparkle.position.set(side * 0.31 + 0.035, 0.48, 0.855);
    character.add(sparkle);

    // Eyebrow
    const brow = new THREE.Mesh(
      new RoundedBoxGeometry(0.22, 0.065, 0.06, 2, 0.02),
      darkMat
    );
    brow.position.set(side * 0.31, 0.64, 0.77);
    brow.rotation.z = side * -0.08;
    character.add(brow);

    // Rosy Cheeks
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), cheekMat);
    cheek.scale.set(1.2, 0.72, 0.45);
    cheek.position.set(side * 0.48, 0.24, 0.68);
    character.add(cheek);
  }

  // Cute Clay Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), clay(0xf2b591));
  nose.position.set(0, 0.34, 0.86);
  character.add(nose);

  // Happy Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.038, 10, 20, Math.PI),
    clay(0xc94a58)
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.16, 0.8);
  character.add(smile);

  // Character-specific Hair & Accessories
  if (id === 'hero-green') {
    // Girl: Eco-scientist with twin side buns, round glasses, and green sprout beret
    const hairMat = clay(0x4b342d);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.position.set(0, 0.45, -0.04);
    character.add(hairCap);

    // Side buns (girl hairstyle)
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), hairMat);
      bun.position.set(side * 0.85, 0.85, -0.15);
      character.add(bun);
    }

    // Mint Beret + Sprout Leaf
    const beret = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), clay(0x3ba864));
    beret.scale.set(1.1, 0.42, 1.05);
    beret.position.set(0.1, 1.22, -0.05);
    beret.rotation.z = -0.15;
    character.add(beret);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), clay(0x6dd68d));
    stem.position.set(0.12, 1.48, 0);
    character.add(stem);

    // Round Glasses
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), glossy(0x3d2c2e));
      rim.position.set(side * 0.31, 0.44, 0.86);
      character.add(rim);
    }
    const bridge = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.04, 0.04, 2, 0.01), glossy(0x3d2c2e));
    bridge.position.set(0, 0.46, 0.86);
    character.add(bridge);
  } else if (id === 'hero-blue') {
    // Boy: Little Architect with yellow safety helmet & star badge
    const hairMat = clay(0x33282a);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.89, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat
    );
    hairCap.position.set(0, 0.46, -0.05);
    character.add(hairCap);

    // Yellow Safety Helmet
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48),
      clay(0xffd15c, 0.45)
    );
    helmet.position.set(0, 0.56, 0);
    character.add(helmet);

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.98, 1.02, 0.12, 24),
      clay(0xf5b82e, 0.45)
    );
    brim.position.set(0, 0.72, 0.12);
    character.add(brim);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glossy(0xffffff));
    badge.position.set(0, 1.08, 0.86);
    character.add(badge);
  } else if (id === 'hero-pink') {
    // Girl: Warm-hearted little angel with wavy bob hair & cute cat-ear headband
    const hairMat = clay(0x5c3a31);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.6),
      hairMat
    );
    hairCap.position.set(0, 0.44, -0.06);
    character.add(hairCap);

    // Long side locks (girl hairstyle)
    for (const side of [-1, 1]) {
      const lock = new THREE.Mesh(
        new RoundedBoxGeometry(0.34, 0.95, 0.45, 4, 0.15),
        hairMat
      );
      lock.position.set(side * 0.76, 0.08, -0.05);
      lock.rotation.z = side * 0.12;
      character.add(lock);
    }

    // Cat-ear Headband
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.06, 10, 28, Math.PI),
      clay(0xffd15c)
    );
    band.position.set(0, 0.48, 0.06);
    character.add(band);

    for (const side of [-1, 1]) {
      const catEar = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 12), clay(0xff77a9));
      catEar.position.set(side * 0.52, 1.32, 0.08);
      catEar.rotation.z = side * -0.35;
      character.add(catEar);
    }
  } else if (id === 'rival-rule') {
    // Woman: Neat strict-yet-cute librarian sister with high bun & square glasses
    const hairMat = clay(0x2c2936);
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hairCap.position.set(0, 0.46, -0.04);
    character.add(hairCap);

    const topBun = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), hairMat);
    topBun.position.set(0, 1.38, -0.2);
    character.add(topBun);

    // Square Glasses
    for (const side of [-1, 1]) {
      const frame = new THREE.Mesh(
        new RoundedBoxGeometry(0.38, 0.28, 0.06, 2, 0.03),
        glossy(0x2c2936)
      );
      frame.position.set(side * 0.31, 0.44, 0.85);
      // Hollow center illusion with thin inner glass
      character.add(frame);

      const lens = new THREE.Mesh(
        new RoundedBoxGeometry(0.3, 0.2, 0.07, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: 0xe6f4ff, roughness: 0.1, transparent: true, opacity: 0.65 })
      );
      lens.position.set(side * 0.31, 0.44, 0.855);
      character.add(lens);
    }
  }

    scene.add(character);
    renderer.render(scene, camera);

    const dataUrl = renderer.domElement.toDataURL('image/png');
    portraitCache.set(id, dataUrl);
    return dataUrl;
  } catch {
    return null;
  } finally {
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
          mat.dispose();
        }
      }
    });
    bumpMap?.dispose();
    renderer.dispose();
  }
}
