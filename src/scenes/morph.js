// Home: one particle cloud that morphs with scroll
// galaxy (Vivid) → neural network (AI Solutions) → 360° sphere (virtual tour) → house (real estate)
import { createStage, trackPointer, dotTexture, onTheme } from './util.js';

const TAU = Math.PI * 2;
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

function galaxy(n) {
  const out = new Float32Array(n * 3);
  const tilt = 0.55, c = Math.cos(tilt), s = Math.sin(tilt);
  for (let i = 0; i < n; i++) {
    const core = Math.random() < 0.18;
    const r = core ? Math.abs(gauss()) * 0.35 : 0.25 + Math.pow(Math.random(), 1.4) * 2.9;
    const arm = (i % 3) * (TAU / 3);
    const a = arm + r * 1.7 + rnd(0.35 / (r + 0.4));
    const x = Math.cos(a) * r + rnd(0.08);
    const z = Math.sin(a) * r + rnd(0.08);
    const y = gauss() * (core ? 0.18 : 0.07 * (1.2 - r / 3.2));
    out[i * 3] = x;
    out[i * 3 + 1] = y * c - z * s;
    out[i * 3 + 2] = y * s + z * c;
  }
  return out;
}

function network(n) {
  const out = new Float32Array(n * 3);
  const nodes = [];
  for (let i = 0; i < 70; i++) {
    const u = Math.random(), v = Math.random();
    const th = TAU * u, ph = Math.acos(2 * v - 1);
    const r = 1.2 + Math.random() * 1.3;
    nodes.push([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.8, r * Math.sin(ph) * Math.sin(th)]);
  }
  const edges = [];
  nodes.forEach((a, i) => {
    nodes.map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2])
      .filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]).slice(0, 3)
      .forEach(([j]) => { if (i < j) edges.push([i, j]); });
  });
  for (let i = 0; i < n; i++) {
    let x, y, z;
    if (Math.random() < 0.32) {
      const nd = nodes[i % nodes.length];
      const sz = 0.05 + (i % 7 === 0 ? 0.08 : 0);
      x = nd[0] + gauss() * sz; y = nd[1] + gauss() * sz; z = nd[2] + gauss() * sz;
    } else {
      const [ia, ib] = edges[i % edges.length];
      const a = nodes[ia], b = nodes[ib], t = Math.random();
      x = a[0] + (b[0] - a[0]) * t + rnd(0.012);
      y = a[1] + (b[1] - a[1]) * t + rnd(0.012);
      z = a[2] + (b[2] - a[2]) * t + rnd(0.012);
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

function sphere360(n) {
  const out = new Float32Array(n * 3);
  const R = 2.15, merid = 16, paral = 11;
  for (let i = 0; i < n; i++) {
    let th, ph;
    const k = Math.random();
    if (k < 0.34) { th = Math.floor(Math.random() * merid) * (TAU / merid); ph = Math.random() * Math.PI; }
    else if (k < 0.68) { ph = (Math.floor(Math.random() * (paral - 1)) + 1) * (Math.PI / paral); th = Math.random() * TAU; }
    else if (k < 0.8) { ph = Math.PI / 2 + rnd(0.02); th = Math.random() * TAU; } // equator band
    else { ph = Math.acos(2 * Math.random() - 1); th = Math.random() * TAU; }
    const r = k < 0.8 ? R + rnd(0.008) : R * (0.25 + Math.random() * 0.1); // a few inside = the camera "eye"
    out.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  return out;
}

function house(n) {
  const out = new Float32Array(n * 3);
  const W = 1.6, D = 1.15, H = 1.3, P = 2.25, y0 = -1.2; // half width, half depth, wall height, roof peak
  const v = (x, y, z) => [x, y + y0, z];
  const E = [];
  const box = [[-W, 0, -D], [W, 0, -D], [W, 0, D], [-W, 0, D]];
  for (let i = 0; i < 4; i++) {
    const a = box[i], b = box[(i + 1) % 4];
    E.push([v(...a), v(...b)]);
    E.push([v(a[0], H, a[2]), v(b[0], H, b[2])]);
    E.push([v(...a), v(a[0], H, a[2])]);
  }
  E.push([v(-W, P, 0), v(W, P, 0)]);
  [-W, W].forEach((x) => { E.push([v(x, H, -D), v(x, P, 0)]); E.push([v(x, H, D), v(x, P, 0)]); });
  // door + windows on the front (z = D)
  const rect = (x0, x1, ya, yb, z) => { E.push([v(x0, ya, z), v(x1, ya, z)], [v(x1, ya, z), v(x1, yb, z)], [v(x1, yb, z), v(x0, yb, z)], [v(x0, yb, z), v(x0, ya, z)]); };
  rect(-0.25, 0.25, 0, 0.85, D);
  rect(-1.25, -0.6, 0.45, 0.95, D); rect(0.6, 1.25, 0.45, 0.95, D);
  rect(-0.9, -0.2, 0.45, 0.95, -D); rect(0.2, 0.9, 0.45, 0.95, -D);
  E.push([v(-1.25, 0.7, D), v(-0.6, 0.7, D)], [v(0.6, 0.7, D), v(1.25, 0.7, D)]);
  const lens = E.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lens.reduce((s, l) => s + l, 0);
  const pick = () => { let r = Math.random() * total; for (let i = 0; i < E.length; i++) { r -= lens[i]; if (r <= 0) return i; } return E.length - 1; };
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    let p;
    if (k < 0.62) {
      const [a, b] = E[pick()], t = Math.random();
      p = [a[0] + (b[0] - a[0]) * t + rnd(0.01), a[1] + (b[1] - a[1]) * t + rnd(0.01), a[2] + (b[2] - a[2]) * t + rnd(0.01)];
    } else if (k < 0.8) { // roof surface
      const t = Math.random(), side = Math.random() < 0.5 ? -1 : 1;
      p = v(rnd(W), H + (P - H) * t, side * D * (1 - t));
    } else { // floor grid + plot
      const gx = Math.random() < 0.5;
      const line = (Math.floor(Math.random() * 11) - 5) * 0.5;
      p = gx ? v(line, 0, rnd(2.6)) : v(rnd(2.6), 0, line);
      p[1] += rnd(0.004);
    }
    out.set(p, i * 3);
  }
  return out;
}

const vertex = /* glsl */`
  attribute vec3 aP0; attribute vec3 aP1; attribute vec3 aP2; attribute vec3 aP3;
  attribute float aRand; attribute vec3 aDir;
  uniform float uMorph; uniform float uTime; uniform float uSize; uniform float uPR;
  varying float vTint; varying float vAlpha; varying float vSpark;
  vec3 shape(float i) {
    if (i < 0.5) return aP0; if (i < 1.5) return aP1; if (i < 2.5) return aP2; return aP3;
  }
  float tint(float i) {
    if (i < 0.5) return step(0.55, aRand) * 0.9; if (i < 1.5) return 1.0; if (i < 2.5) return 0.0; return 0.12;
  }
  void main() {
    float seg = clamp(uMorph, 0.0, 2.999);
    float i = floor(seg);
    float f = seg - i;
    float d = aRand * 0.35;
    float k = smoothstep(d, d + 0.65, f);
    vec3 pos = mix(shape(i), shape(i + 1.0), k);
    pos += aDir * sin(k * 3.14159) * (0.6 + aRand * 1.4);       // burst between shapes
    pos += 0.025 * vec3(sin(uTime * 0.9 + aRand * 40.0), cos(uTime * 0.7 + aRand * 25.0), sin(uTime * 0.8 + aRand * 13.0));
    vTint = mix(tint(i), tint(i + 1.0), k);
    vSpark = step(0.965, fract(aRand * 91.7));
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.45 + aRand * 0.9 + vSpark * 1.4) * uPR / -mv.z;
    vAlpha = smoothstep(14.0, 4.0, -mv.z);
  }
`;
const fragment = /* glsl */`
  uniform sampler2D uTex; uniform vec3 uA; uniform vec3 uB; uniform vec3 uSpark; uniform float uAlpha;
  varying float vTint; varying float vAlpha; varying float vSpark;
  void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    vec3 col = mix(uA, uB, vTint);
    col = mix(col, uSpark, vSpark * 0.75);
    gl_FragColor = vec4(col, t.a * vAlpha * uAlpha);
  }
`;

export default function init(el, { reduced, ScrollTrigger }) {
  const stage = createStage(el, { fov: 40 });
  const { THREE, scene, camera, renderer, isMobile } = stage;
  camera.position.set(0, 0, 8.2);

  const N = isMobile ? 7000 : 15000;
  const geo = new THREE.BufferGeometry();
  const shapes = [galaxy(N), network(N), sphere360(N), house(N)];
  shapes.forEach((s, i) => geo.setAttribute(`aP${i}`, new THREE.BufferAttribute(s, 3)));
  geo.setAttribute('position', new THREE.BufferAttribute(shapes[0], 3));
  const rand = new Float32Array(N), dir = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    rand[i] = Math.random();
    const th = Math.random() * TAU, ph = Math.acos(2 * Math.random() - 1);
    dir.set([Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)], i * 3);
  }
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
  geo.setAttribute('aDir', new THREE.BufferAttribute(dir, 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);

  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uMorph: { value: 0 }, uTime: { value: 0 },
      uSize: { value: isMobile ? 26 : 30 }, uPR: { value: renderer.getPixelRatio() },
      uTex: { value: dotTexture(THREE) },
      uA: { value: new THREE.Color('#ff6a26') }, uB: { value: new THREE.Color('#5b86ff') },
      uSpark: { value: new THREE.Color('#ffffff') }, uAlpha: { value: 0.55 },
    },
  });
  // dark: glowing additive dots · light: solid ink-like dots
  onTheme((t) => {
    const light = t === 'light';
    mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.uniforms.uA.value.set(light ? '#e8500a' : '#ff6a26');
    mat.uniforms.uB.value.set(light ? '#2f5bea' : '#5b86ff');
    mat.uniforms.uSpark.value.set(light ? '#0e0e0e' : '#ffffff');
    mat.uniforms.uAlpha.value = light ? 0.7 : 0.55;
    mat.needsUpdate = true;
  });
  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  // where the cloud sits for each step (text alternates sides)
  const layout = isMobile
    ? [[0, 0.9, 1.0], [0, 1.1, 0.85], [0, 1.1, 0.85], [0, 1.0, 0.85]]
    : [[1.9, 0.35, 1.0], [2.0, 0, 1.0], [-2.0, 0, 1.0], [2.0, -0.1, 1.0]];

  const state = { target: 0, morph: 0 };
  const fixed = el.dataset.shape !== undefined ? Number(el.dataset.shape) : null;
  if (fixed !== null) {
    // static hero: assemble from the galaxy into one shape, then hold it
    const spot = isMobile ? [0, 1.3, 0.75] : [2.3, 0.25, 0.95];
    for (let i = 0; i < layout.length; i++) layout[i] = spot; // hold one place, text sits on the left
    state.morph = Math.max(0, fixed - 1);
    state.target = fixed;
  } else {
    const wrap = el.closest('[data-morph-wrap]') || el.parentElement;
    ScrollTrigger.create({
      trigger: wrap, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => { state.target = self.progress * 3; },
    });
  }

  const ptr = trackPointer();
  const sm = { x: 0, y: 0 };
  stage.onResize = () => { mat.uniforms.uPR.value = renderer.getPixelRatio(); };

  stage.loop((t, dt) => {
    state.morph += (state.target - state.morph) * Math.min(1, dt * 3.2);
    mat.uniforms.uMorph.value = state.morph;
    mat.uniforms.uTime.value = t;
    const seg = Math.min(2.999, state.morph), i = Math.floor(seg), f = seg - i;
    const a = layout[i], b = layout[i + 1];
    const e = f * f * (3 - 2 * f);
    group.position.x = a[0] + (b[0] - a[0]) * e;
    group.position.y = a[1] + (b[1] - a[1]) * e;
    group.scale.setScalar(a[2] + (b[2] - a[2]) * e);
    if (!reduced) {
      sm.x += (ptr.x - sm.x) * 0.04; sm.y += (ptr.y - sm.y) * 0.04;
      points.rotation.y += dt * (0.06 + (state.morph > 2.5 ? -0.03 : 0));
      group.rotation.x = -sm.y * 0.25 + (state.morph > 2.5 ? 0.18 : 0.05);
      group.rotation.z = sm.x * 0.08;
    }
  });
}
