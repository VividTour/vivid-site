// Visual: an empty room that gets "AI-furnished" — the virtual staging idea in 3D.
import { createStage } from './util.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export default function init(el, { reduced, gsap }) {
  const stage = createStage(el, { fov: 36, shadows: true, alpha: false });
  const { THREE, scene, camera, renderer, isMobile } = stage;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene.background = new THREE.Color('#0d0d11');
  scene.fog = new THREE.Fog('#0d0d11', 16, 30);

  camera.position.set(isMobile ? 9.5 : 7.6, isMobile ? 6.2 : 5.2, isMobile ? 9.5 : 7.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(-0.6, 1.0, -0.6);
  controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
  controls.minPolarAngle = 0.6; controls.maxPolarAngle = 1.35;
  controls.minAzimuthAngle = 0.15; controls.maxAzimuthAngle = Math.PI / 2 - 0.15;
  controls.rotateSpeed = 0.6;
  controls.update();

  const S = 4, H = 3.2; // half room size, wall height
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...o });
  const mesh = (geo, m, { x = 0, y = 0, z = 0, rx = 0, ry = 0, shadow = true } = {}) => {
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, 0);
    me.castShadow = shadow; me.receiveShadow = true; return me;
  };
  const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);

  // ── shell ──
  const floorMat = mat('#7d7a75', { roughness: 0.95 });
  const wallMat = mat('#d9d3c7');
  scene.add(mesh(new THREE.BoxGeometry(S * 2, 0.1, S * 2), floorMat, { y: -0.05, shadow: false }));
  scene.add(mesh(new THREE.BoxGeometry(S * 2, H, 0.12), wallMat, { y: H / 2, z: -S, shadow: false }));
  scene.add(mesh(new THREE.BoxGeometry(0.12, H, S * 2), wallMat, { x: -S, y: H / 2, shadow: false }));
  // skirting
  const skirt = mat('#bdb6a8');
  scene.add(mesh(new THREE.BoxGeometry(S * 2, 0.12, 0.04), skirt, { y: 0.06, z: -S + 0.08, shadow: false }));
  scene.add(mesh(new THREE.BoxGeometry(0.04, 0.12, S * 2), skirt, { x: -S + 0.08, y: 0.06, shadow: false }));
  // window on the left wall
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshBasicMaterial({ color: '#ffe2bd' }));
  glow.position.set(-S + 0.07, 1.75, 0.6); glow.rotation.y = Math.PI / 2; scene.add(glow);
  const frameM = mat('#2a2a2e', { roughness: 0.5 });
  [[0, 0.88, 2.75, 0.06], [0, -0.88, 2.75, 0.06], [0, 0, 0.05, 1.8]].forEach(([dz, dy, w, h]) => {
    scene.add(mesh(new THREE.BoxGeometry(0.06, h, w), frameM, { x: -S + 0.09, y: 1.75 + dy, z: 0.6 + dz, shadow: false }));
  });
  [-1.35, 1.35].forEach((dz) => scene.add(mesh(new THREE.BoxGeometry(0.06, 1.8, 0.06), frameM, { x: -S + 0.09, y: 1.75, z: 0.6 + dz, shadow: false })));

  // ── lights ──
  const hemi = new THREE.HemisphereLight('#fff4e6', '#30303a', 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffe0b8', 2.4);
  sun.position.set(-1, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
  sun.shadow.bias = -0.0005; sun.shadow.radius = 4;
  scene.add(sun);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshBasicMaterial({ color: '#fff3d6' }));
  bulb.position.set(0, H - 0.45, 0); scene.add(bulb);
  const cord = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4), mat('#111'), { y: H - 0.2, shadow: false }); scene.add(cord);
  const warm = new THREE.PointLight('#ffb070', 0, 7, 1.6); warm.position.set(1.9, 1.9, -2.6); scene.add(warm);

  // ── furniture (AI staging) ──
  const items = [];
  const add = (group, x, y, z, ry = 0) => {
    group.position.set(x, y, z); group.rotation.y = ry;
    group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.userData.home = new THREE.Vector3(x, y, z);
    group.visible = false;
    scene.add(group); items.push(group);
    return group;
  };
  const woodLight = mat('#b98a5e', { roughness: 0.7 });
  const woodDark = mat('#5a3d28', { roughness: 0.6 });
  const fabric = mat('#c8643b', { roughness: 1 });
  const fabric2 = mat('#e8dfcf', { roughness: 1 });
  const metal = mat('#1d1d22', { roughness: 0.35, metalness: 0.6 });

  // wood floor overlay
  const floorWood = new THREE.Mesh(new THREE.PlaneGeometry(S * 2 - 0.12, S * 2 - 0.12), mat('#a9784f', { roughness: 0.65, transparent: true, opacity: 0 }));
  floorWood.rotation.x = -Math.PI / 2; floorWood.position.set(0.06, 0.005, 0.06); floorWood.receiveShadow = true; scene.add(floorWood);
  // plank lines
  const planks = new THREE.Group();
  for (let i = -S + 0.5; i < S; i += 0.5) planks.add(mesh(new THREE.PlaneGeometry(0.008, S * 2 - 0.12), mat('#6e4b30', { transparent: true, opacity: 0 }), { x: i, y: 0.007, rx: -Math.PI / 2, shadow: false }));
  scene.add(planks);

  // rug
  { const g = new THREE.Group(); g.add(mesh(rbox(3.4, 0.03, 2.4, 0.012), fabric2)); add(g, 0.4, 0.016, -1.4); }
  // sofa against back wall
  { const g = new THREE.Group();
    g.add(mesh(rbox(3.0, 0.42, 1.0), fabric, { y: 0.32 }));
    g.add(mesh(rbox(3.0, 0.75, 0.25), fabric, { y: 0.72, z: -0.38 }));
    g.add(mesh(rbox(0.25, 0.6, 1.0), fabric, { x: -1.5, y: 0.5 }));
    g.add(mesh(rbox(0.25, 0.6, 1.0), fabric, { x: 1.5, y: 0.5 }));
    [-0.7, 0.7].forEach((x) => g.add(mesh(rbox(1.3, 0.16, 0.85, 0.07), fabric, { x, y: 0.6, z: 0.05 })));
    [-1.05, 0.95].forEach((x, i) => g.add(mesh(rbox(0.45, 0.42, 0.14, 0.06), i ? fabric2 : mat('#2f3b52'), { x, y: 0.88, z: -0.2, rx: -0.2 })));
    [[-1.4, -0.4], [1.4, -0.4], [-1.4, 0.4], [1.4, 0.4]].forEach(([x, z]) => g.add(mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.12), woodDark, { x, y: 0.06, z })));
    add(g, 0.4, 0, -3.3); }
  // coffee table
  { const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 40), woodLight, { y: 0.42 }));
    g.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 40), woodLight, { y: 0.12 }));
    [0, 1, 2].forEach((k) => { const a = k * 2.094; g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42), metal, { x: Math.cos(a) * 0.42, y: 0.21, z: Math.sin(a) * 0.42 })); });
    g.add(mesh(rbox(0.32, 0.05, 0.24, 0.01), mat('#2f3b52'), { x: 0.1, y: 0.48, z: 0.05, ry: 0.3 }));
    g.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 16), fabric2, { x: -0.25, y: 0.52, z: -0.1 }));
    add(g, 0.4, 0, -1.4); }
  // armchair
  { const g = new THREE.Group();
    g.add(mesh(rbox(0.9, 0.36, 0.85), mat('#2f3b52'), { y: 0.36 }));
    g.add(mesh(rbox(0.9, 0.6, 0.18), mat('#2f3b52'), { y: 0.74, z: -0.34 }));
    [-0.42, 0.42].forEach((x) => g.add(mesh(rbox(0.12, 0.42, 0.85), mat('#2f3b52'), { x, y: 0.52 })));
    [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]].forEach(([x, z]) => g.add(mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.18), woodDark, { x, y: 0.09, z })));
    add(g, -2.6, 0, -0.9, Math.PI / 2.6); }
  // floor lamp (with the warm light)
  let lampShade;
  { const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 24), metal, { y: 0.02 }));
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.6), metal, { y: 0.82 }));
    const shade = mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 24, 1, true), mat('#f3e7d3', { side: THREE.DoubleSide, emissive: '#ffb070', emissiveIntensity: 0 }), { y: 1.72 });
    lampShade = shade.material; g.add(shade);
    add(g, 1.9, 0, -2.6); }
  // side table + plant
  { const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.55, 24), mat('#3b3b40', { roughness: 0.5 }), { y: 0.275 }));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 16), mat('#e5ddd0'), { y: 0.63 }));
    const leaf = mat('#4f7a4a');
    for (let k = 0; k < 6; k++) g.add(mesh(new THREE.SphereGeometry(0.12, 10, 8), leaf, { x: Math.cos(k) * 0.09, y: 0.78 + (k % 3) * 0.07, z: Math.sin(k) * 0.09 }));
    add(g, -1.5, 0, -3.35); }
  // big plant in pot
  { const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 24), mat('#c9b9a3'), { y: 0.25 }));
    const leaf = mat('#3f6b3f');
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      g.add(mesh(new THREE.ConeGeometry(0.16, 0.9, 6), leaf, { x: Math.cos(a) * 0.12, y: 0.9 + (k % 3) * 0.12, z: Math.sin(a) * 0.12, rx: Math.sin(a) * 0.5, ry: 0 }));
    }
    add(g, -3.45, 0, -3.4); }
  // shelf on the left wall + books
  { const g = new THREE.Group();
    [0, 0.45].forEach((y) => g.add(mesh(new THREE.BoxGeometry(0.28, 0.04, 1.6), woodDark, { y })));
    const cols = ['#c8643b', '#2f3b52', '#e8dfcf', '#6d8a6a', '#d9a441'];
    for (let k = 0; k < 9; k++) {
      const h = 0.24 + ((k * 37) % 10) / 70;
      g.add(mesh(new THREE.BoxGeometry(0.2, h, 0.06), mat(cols[k % 5]), { y: 0.02 + h / 2, z: -0.65 + k * 0.08 }));
    }
    g.add(mesh(new THREE.SphereGeometry(0.1, 16, 16), fabric2, { y: 0.57, z: 0.4 }));
    add(g, -S + 0.2, 1.5, -2.2); }
  // wall art above sofa
  { const g = new THREE.Group();
    const arts = [['#c8643b', 1.0, 0.75, -0.75], ['#2f3b52', 0.75, 0.95, 0.35], ['#d9a441', 0.5, 0.5, 1.15]];
    arts.forEach(([c, w, h, x]) => {
      g.add(mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), metal, { x }));
      const canvas = mesh(new THREE.PlaneGeometry(w, h), mat('#efe9de'), { x, z: 0.025, shadow: false }); g.add(canvas);
      g.add(mesh(new THREE.CircleGeometry(Math.min(w, h) * 0.3, 32), mat(c), { x: x + w * 0.08, y: -h * 0.06, z: 0.03, shadow: false }));
    });
    add(g, 0.4, 2.15, -S + 0.1); }
  // pendant lamp replaces the bare bulb
  const pendant = new THREE.Group();
  pendant.add(mesh(new THREE.SphereGeometry(0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#1d1d22', { side: THREE.DoubleSide, roughness: 0.4, metalness: 0.4 }), { y: 0 }));
  add(pendant, 0.4, H - 0.65, -1.4);

  // ── state ──
  const wallTo = (hex, duration) => {
    const from = wallMat.color.clone(), to = new THREE.Color(hex), p = { t: 0 };
    return gsap.to(p, { t: 1, duration, onUpdate: () => wallMat.color.lerpColors(from, to, p.t) });
  };
  let furnished = false;
  const label = el.parentElement.querySelector('[data-room-state]');
  const setFurnished = (on) => {
    if (on === furnished) return;
    furnished = on;
    el.parentElement.querySelectorAll('[data-room]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.room === 'on') === on)));
    if (label) label.textContent = on ? label.dataset.on : label.dataset.off;
    if (reduced) {
      items.forEach((g) => { g.visible = on; g.position.copy(g.userData.home); g.scale.setScalar(1); });
      floorWood.material.opacity = on ? 1 : 0;
      planks.children.forEach((p) => { p.material.opacity = on ? 0.5 : 0; });
      warm.intensity = on ? 6 : 0; lampShade.emissiveIntensity = on ? 1.2 : 0; bulb.visible = cord.visible = !on;
      wallMat.color.set(on ? '#ece4d6' : '#d9d3c7');
      return;
    }
    const tl = gsap.timeline();
    if (on) {
      tl.to(floorWood.material, { opacity: 1, duration: 0.8, ease: 'power2.out' }, 0);
      planks.children.forEach((p) => tl.to(p.material, { opacity: 0.5, duration: 0.8 }, 0));
      tl.add(wallTo('#ece4d6', 0.8), 0);
      items.forEach((g, i) => {
        g.visible = true;
        tl.fromTo(g.position, { y: g.userData.home.y + 2.6 }, { y: g.userData.home.y, duration: 0.9, ease: 'bounce.out' }, 0.15 + i * 0.09);
        tl.fromTo(g.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(2)' }, 0.15 + i * 0.09);
      });
      tl.add(() => { bulb.visible = false; cord.visible = false; }, 0.9);
      tl.to(warm, { intensity: 6, duration: 1.2 }, 1.1);
      tl.to(lampShade, { emissiveIntensity: 1.2, duration: 1.2 }, 1.1);
    } else {
      tl.to(warm, { intensity: 0, duration: 0.4 }, 0);
      tl.to(lampShade, { emissiveIntensity: 0, duration: 0.4 }, 0);
      [...items].reverse().forEach((g, i) => {
        tl.to(g.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.45, ease: 'back.in(2)', onComplete: () => { g.visible = false; } }, i * 0.05);
      });
      tl.to(floorWood.material, { opacity: 0, duration: 0.6 }, 0.4);
      planks.children.forEach((p) => tl.to(p.material, { opacity: 0, duration: 0.6 }, 0.4));
      tl.add(wallTo('#d9d3c7', 0.6), 0.4);
      tl.add(() => { bulb.visible = true; cord.visible = true; }, 0.5);
    }
  };
  el.parentElement.querySelectorAll('[data-room]').forEach((b) => b.addEventListener('click', () => setFurnished(b.dataset.room === 'on')));
  // demo itself once it is on screen
  const io = new IntersectionObserver((e) => {
    if (e[0].isIntersecting) { io.disconnect(); setTimeout(() => setFurnished(true), 900); }
  }, { threshold: 0.5 });
  io.observe(el);

  let idle = 0;
  controls.addEventListener('start', () => { idle = -1; });
  controls.addEventListener('end', () => { idle = 0; });
  const baseAz = Math.PI / 4;
  stage.loop((t, dt) => {
    if (!reduced && idle >= 0) {
      idle += dt;
      if (idle > 2) { // gentle sway when nobody is dragging
        const az = baseAz + Math.sin(t * 0.25) * 0.35;
        const r = Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
        camera.position.x += (controls.target.x + Math.sin(az) * r - camera.position.x) * 0.01;
        camera.position.z += (controls.target.z + Math.cos(az) * r - camera.position.z) * 0.01;
      }
    }
    controls.update();
  });
}
