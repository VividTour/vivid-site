import * as THREE from 'three';

/**
 * Shared renderer setup: sizes to its container, caps pixel ratio,
 * pauses when off-screen or the tab is hidden.
 */
export function createStage(el, { alpha = true, antialias = true, fov = 45, near = 0.1, far = 100, shadows = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ alpha, antialias, powerPreference: 'high-performance' });
  const isMobile = window.matchMedia('(max-width: 720px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);

  const size = { w: 1, h: 1 };
  const resize = () => {
    const w = el.clientWidth || window.innerWidth;
    const h = el.clientHeight || window.innerHeight;
    size.w = w; size.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    stage.onResize?.(w, h);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  let visible = true;
  const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: '100px' });
  io.observe(el);

  const clock = new THREE.Clock();
  const stage = {
    THREE, renderer, scene, camera, size, isMobile,
    onResize: null,
    loop(fn) {
      renderer.setAnimationLoop(() => {
        if (!visible || document.hidden) { clock.getDelta(); return; }
        const dt = Math.min(clock.getDelta(), 0.05);
        fn(clock.elapsedTime, dt);
        renderer.render(scene, camera);
      });
    },
    renderOnce() { renderer.render(scene, camera); },
  };
  resize();
  return stage;
}

/** Calls fn('dark' | 'light') now and whenever the site theme changes. */
export function onTheme(fn) {
  fn(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  window.addEventListener('vivid:theme', (e) => fn(e.detail));
}

/** Normalised pointer (-1..1) relative to the window, smoothed by the caller. */
export function trackPointer() {
  const p = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    p.x = (e.clientX / window.innerWidth) * 2 - 1;
    p.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }, { passive: true });
  return p;
}

/** Soft round sprite for point clouds. */
export function dotTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.7)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
