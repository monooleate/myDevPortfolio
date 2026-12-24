// three.js renderer for the black hole page. Imported lazily (dynamic
// import in BlackHole.jsx) so three.js only loads on this page, and only in
// the browser.
//
// One full-screen quad, two passes: the ray trace into a half-float target,
// then glow from its mip chain plus tone mapping.

import {
  WebGLRenderer,
  WebGLRenderTarget,
  OrthographicCamera,
  PlaneGeometry,
  RawShaderMaterial,
  Scene,
  Mesh,
  Vector2,
  GLSL3,
  HalfFloatType,
  LinearMipmapLinearFilter,
  LinearFilter,
  LinearSRGBColorSpace,
} from 'three';
import { vert, frag, post } from './shaders';
import { isco } from './kerrMath';

const UNIFORMS = ['A', 'R', 'Theta', 'Phi', 'Temp', 'Time', 'In', 'Bend', 'Shift', 'Disk', 'Grid'];

// `state` is a plain mutable object owned by the page:
//   { spin, tilt, dist, temp, bend, shift, disk, grid, play, phi, t, dirty }
// The page mutates it and sets `dirty`; the loop here reads it every frame.
// `isDragging()` pauses the slow camera drift while the user orbits.
// Throws if WebGL 2 or the shaders are not usable. Returns { dispose }.
export function createBlackHoleRenderer(canvas, { state: S, isDragging }) {
  const gl = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = LinearSRGBColorSpace; // the last pass does its own encoding
  const target = new WebGLRenderTarget(4, 4, {
    type: HalfFloatType,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  const cam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new PlaneGeometry(2, 2);
  const materials = [];
  const pass = (fragmentShader, uniforms) => {
    const mat = new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: 'in vec3 position;in vec2 uv;' + vert,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    materials.push(mat);
    const scene = new Scene();
    const mesh = new Mesh(quad, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return scene;
  };

  const u = { uRes: { value: new Vector2() } };
  for (const k of UNIFORMS) u['u' + k] = { value: 0 };
  const pu = { tMap: { value: target.texture }, uRes: u.uRes, uGlow: { value: 1 } };
  const hole = pass(frag, u);
  const screen = pass(post, pu);

  let quality = Math.min(window.devicePixelRatio || 1, 1.25);
  let raf = 0;
  let size = null;
  let watch = null;

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setPixelRatio(quality);
    gl.setSize(w, h, false);
    target.setSize(canvas.width, canvas.height);
    u.uRes.value.set(canvas.width, canvas.height);
    S.dirty = true;
  }

  function draw() {
    const o = {
      A: S.spin,
      R: S.dist,
      Theta: (S.tilt * Math.PI) / 180,
      Phi: S.phi,
      Temp: S.temp,
      Time: S.t,
      In: isco(S.spin),
      Bend: +S.bend,
      Shift: +S.shift,
      Disk: +S.disk,
      Grid: +S.grid,
    };
    for (const k in o) u['u' + k].value = o[k];
    pu.uGlow.value = S.grid ? 0.4 : 1;
    gl.setRenderTarget(target);
    gl.render(hole, cam);
    gl.setRenderTarget(null);
    gl.render(screen, cam);
  }

  function dispose() {
    cancelAnimationFrame(raf);
    size?.disconnect();
    watch?.disconnect();
    quad.dispose();
    for (const m of materials) m.dispose();
    target.dispose();
    gl.dispose();
  }

  try {
    resize();
    draw();
    if (gl.info.programs.some((p) => p.diagnostics && !p.diagnostics.runnable)) {
      throw new Error('Black hole shader failed to compile');
    }
  } catch (e) {
    dispose();
    throw e;
  }

  size = new ResizeObserver(resize);
  size.observe(canvas);
  let seen = true;
  watch = new IntersectionObserver((entries) => {
    seen = entries[entries.length - 1].isIntersecting;
  });
  watch.observe(canvas);

  let last = 0;
  let slow = 0;
  function tick(now) {
    const dt = now - last;
    last = now;
    if (seen && (S.play || S.dirty)) {
      if (S.play && dt < 200) {
        S.t += dt * 0.006;
        if (!isDragging()) S.phi += dt * 0.000012;
        // trade sharpness for smoothness on slower graphics cards
        slow = dt > 30 ? slow + 1 : Math.max(0, slow - 1);
        if (slow > 20 && quality > 0.4) {
          quality = Math.max(0.4, quality * 0.8);
          slow = 0;
          resize();
        }
      }
      S.dirty = false;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);

  return { dispose };
}
