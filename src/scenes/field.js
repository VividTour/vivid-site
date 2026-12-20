// Ambient hero for secondary pages: a waving field of dots that reacts to the pointer.
import { createStage, trackPointer, onTheme } from './util.js';

const vertex = /* glsl */`
  uniform float uTime; uniform vec2 uMouse; uniform float uPR; uniform float uSize;
  varying float vH; varying float vX;
  void main() {
    vec3 p = position;
    float w = sin(p.x * 0.35 + uTime * 0.6) * 0.45 + cos(p.z * 0.4 + uTime * 0.45) * 0.4
            + sin((p.x + p.z) * 0.18 + uTime * 0.3) * 0.6;
    float d = distance(p.xz, uMouse);
    w += exp(-d * d * 0.08) * 1.4 * sin(d * 1.4 - uTime * 3.0);
    p.y += w;
    vH = w; vX = p.x;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uPR / -mv.z;
  }
`;
const fragment = /* glsl */`
  uniform vec3 uA; uniform vec3 uB; uniform float uLift; uniform float uAlpha;
  varying float vH; varying float vX;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.15, length(c));
    vec3 col = mix(uB, uA, smoothstep(-14.0, 14.0, vX));
    col += vec3(uLift) * smoothstep(0.6, 1.6, vH);
    gl_FragColor = vec4(col, a * uAlpha * (0.35 + smoothstep(-1.2, 1.4, vH) * 0.65));
  }
`;

export default function init(el, { reduced }) {
  const stage = createStage(el, { fov: 50 });
  const { THREE, scene, camera, renderer, isMobile } = stage;
  camera.position.set(0, 5.5, 13);
  camera.lookAt(0, 0, -2);

  const nx = isMobile ? 80 : 140, nz = isMobile ? 50 : 80, sx = 32, sz = 22;
  const pos = new Float32Array(nx * nz * 3);
  let k = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    pos[k++] = (i / (nx - 1) - 0.5) * sx; pos[k++] = 0; pos[k++] = (j / (nz - 1) - 0.5) * sz - 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }, uMouse: { value: new THREE.Vector2(99, 99) }, uPR: { value: renderer.getPixelRatio() },
      uSize: { value: 40 }, uA: { value: new THREE.Color('#ff6a26') }, uB: { value: new THREE.Color('#5b86ff') },
      uLift: { value: 0.25 }, uAlpha: { value: 1 },
    },
  });
  onTheme((t) => {
    const light = t === 'light';
    mat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.uniforms.uA.value.set(light ? '#e8500a' : '#ff6a26');
    mat.uniforms.uB.value.set(light ? '#2f5bea' : '#5b86ff');
    mat.uniforms.uLift.value = light ? -0.15 : 0.25;
    mat.uniforms.uAlpha.value = light ? 0.45 : 1;
    mat.needsUpdate = true;
  });
  scene.add(new THREE.Points(geo, mat));

  const ptr = trackPointer();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  stage.loop((t) => {
    mat.uniforms.uTime.value = reduced ? 0 : t;
    ndc.set(ptr.x, ptr.y);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) mat.uniforms.uMouse.value.lerp(new THREE.Vector2(hit.x, hit.z), 0.08);
    camera.position.x += (ptr.x * 1.2 - camera.position.x) * 0.03;
    camera.lookAt(0, 0, -2);
  });
}
