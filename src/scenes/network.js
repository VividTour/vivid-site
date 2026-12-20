// AI Solutions: business units → secure tunnel → central server (ERP)
// Orange packets = daily reports going up; blue packets = jobs going down to devices.
import { createStage, dotTexture } from './util.js';

export default function init(el, { reduced }) {
  const stage = createStage(el, { fov: 38 });
  const { THREE, scene, camera, isMobile } = stage;
  camera.position.set(0, 3.2, isMobile ? 13 : 10.5);
  camera.lookAt(0, 0, 0);
  scene.fog = new THREE.Fog(0x08080a, 8, 22);

  const lang = document.documentElement.lang;
  const ORANGE = new THREE.Color('#ff6a26');
  const BLUE = new THREE.Color('#5b86ff');
  const tex = dotTexture(THREE);
  const world = new THREE.Group();
  scene.add(world);

  // starfield
  {
    const n = 900, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 9 + Math.random() * 9, th = Math.random() * Math.PI * 2, y = (Math.random() * 2 - 1) * 6;
      p.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    world.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, map: tex, transparent: true, opacity: 0.5, depthWrite: false, color: 0x9aa6c8 })));
  }

  // hub = central server
  const hub = new THREE.Group();
  hub.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), new THREE.MeshBasicMaterial({ color: BLUE, wireframe: true, transparent: true, opacity: 0.55 })));
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 3), new THREE.MeshBasicMaterial({ color: 0x9db4ff }));
  hub.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: BLUE, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.scale.setScalar(4.2); hub.add(halo);
  world.add(hub);

  // tunnel ring (secure outbound connection)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.8 }));
  ring.rotation.x = Math.PI / 2; world.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.006, 8, 160), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.35 }));
  ring2.rotation.x = Math.PI / 2; world.add(ring2);
  // dashes running around the ring
  const dashN = 60, dashP = new Float32Array(dashN * 3);
  const dashGeo = new THREE.BufferGeometry(); dashGeo.setAttribute('position', new THREE.BufferAttribute(dashP, 3));
  world.add(new THREE.Points(dashGeo, new THREE.PointsMaterial({ size: 0.12, map: tex, color: ORANGE, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));

  // business units
  const names = lang === 'en'
    ? ['Hotel', 'Karaoke', 'Restaurant', 'Waterpark', 'Theme park', 'Head office']
    : ['Hotel', 'Karaoke', 'F&B / Resto', 'Waterpark', 'Theme park', 'Kantor pusat'];
  const R = 4.6;
  const units = names.map((name, i) => {
    const a = (i / names.length) * Math.PI * 2 + 0.3;
    const pos = new THREE.Vector3(Math.cos(a) * R, (i % 2 ? 0.7 : -0.55), Math.sin(a) * R);
    const g = new THREE.Group(); g.position.copy(pos);
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xf4f1ea, wireframe: true }));
    const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: ORANGE }));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: ORANGE, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.scale.setScalar(1.3);
    g.add(m, inner, glow); world.add(g);
    // curved link to the hub, entering through the tunnel ring
    const mid = pos.clone().multiplyScalar(0.45); mid.y += 1.1;
    const curve = new THREE.QuadraticBezierCurve3(pos.clone(), mid, new THREE.Vector3(0, 0, 0));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(60)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.14 }));
    world.add(line);
    return { name, g, m, curve };
  });

  // packets
  const packets = [];
  const pGeo = new THREE.SphereGeometry(0.06, 10, 10);
  units.forEach((u, i) => {
    for (let k = 0; k < 3; k++) {
      const up = k !== 2;
      const mesh = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: up ? ORANGE : BLUE }));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: up ? ORANGE : BLUE, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      s.scale.setScalar(0.5); mesh.add(s);
      world.add(mesh);
      packets.push({ mesh, u, up, t: (k / 3 + i * 0.13) % 1, speed: 0.16 + Math.random() * 0.08 });
    }
  });

  // HTML labels
  const labels = [];
  const addLabel = (text, obj, cls = '') => {
    const d = document.createElement('div'); d.className = `label3d ${cls}`; d.textContent = text;
    el.appendChild(d); labels.push({ d, obj });
  };
  addLabel(lang === 'en' ? 'Central server · ERP' : 'Server pusat · ERP', hub, 'hub');
  units.forEach((u) => addLabel(u.name, u.g));
  const v = new THREE.Vector3();

  // mode toggle
  let mode = 'all';
  el.parentElement.querySelectorAll('[data-flow]').forEach((b, _, all) => {
    b.addEventListener('click', () => {
      mode = b.dataset.flow;
      all.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
  });

  // drag to rotate
  let drag = null, rotY = 0, velY = reduced ? 0 : 0.0016;
  el.addEventListener('pointerdown', (e) => { drag = e.clientX; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (drag === null) return; const dx = e.clientX - drag; drag = e.clientX; velY = dx * 0.0009; rotY += dx * 0.005; });
  const end = () => { drag = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);

  stage.loop((t, dt) => {
    if (drag === null && !reduced) velY += (0.0016 - velY) * 0.02;
    rotY += velY * (drag === null ? 60 * dt : 0);
    world.rotation.y = rotY;
    hub.rotation.y = t * 0.3; hub.rotation.x = t * 0.15;
    core.scale.setScalar(1 + Math.sin(t * 2.2) * 0.05);
    ring.rotation.z = t * 0.2;
    for (let i = 0; i < dashN; i++) {
      const a = (i / dashN) * Math.PI * 2 + t * 0.6;
      dashP.set([Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75], i * 3);
    }
    dashGeo.attributes.position.needsUpdate = true;
    units.forEach((u, i) => { u.m.rotation.y = t * 0.8 + i; u.g.position.y += Math.sin(t * 1.2 + i) * 0.0015; });

    packets.forEach((p) => {
      const on = mode === 'all' || (mode === 'up' && p.up) || (mode === 'down' && !p.up);
      p.mesh.visible = on;
      if (!on) return;
      p.t = (p.t + dt * p.speed * (reduced ? 0.3 : 1)) % 1;
      p.mesh.position.copy(p.u.curve.getPoint(p.up ? p.t : 1 - p.t));
      p.mesh.scale.setScalar(Math.sin(p.t * Math.PI) * 1.2 + 0.2);
    });

    const w = stage.size.w, h = stage.size.h;
    labels.forEach(({ d, obj }) => {
      obj.getWorldPosition(v); v.y += obj === hub ? 1.35 : 0.55; v.project(camera);
      const hidden = v.z > 1;
      d.style.opacity = hidden ? 0 : 1;
      d.style.transform = `translate(-50%, -50%) translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
    });
  });
}
