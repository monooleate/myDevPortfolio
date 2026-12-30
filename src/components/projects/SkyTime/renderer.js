// The sky in WebGL2: one fragment shader paints the night, the dusk, the
// Milky Way and the ground; the stars are points that the vertex shader moves
// through the years, turns with the Earth and lays flat. The lines and names
// are drawn over it by overlay.js with the same numbers (astro.js).
import { BEHIND, flip } from './astro.js';

const BACK_VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;

const BACK_FRAG = `#version 300 es
precision highp float;
out vec4 result;
uniform vec2 size;
uniform float zoom, earth;
uniform mat3 out_, sky; // horizon <- camera, J2000 <- horizon
uniform vec3 sun;
const vec3 POLE = vec3(-.867666, -.198076, .455984); // of the Milky Way
const vec3 HEART = vec3(-.054876, -.873437, -.483835); // and its centre

float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= .5; } return s; }

void main() {
  vec2 q = (gl_FragCoord.xy - .5 * size) / zoom;
  float r = dot(q, q), z = (4. - r) / (4. + r);
  vec3 h = out_ * vec3(q * (1. + z) * .5, z);
  float alt = h.z, up = clamp(alt, 0., 1.), low = pow(1. - up, 5.);
  float dusk = smoothstep(-.32, -.02, sun.z), day = smoothstep(-.09, .2, sun.z);

  vec3 c = mix(vec3(.012, .018, .045), vec3(.05, .068, .125), low);
  // the Milky Way is a glow where it really is; its clouds are only drawn
  vec3 j = sky * h;
  float b = dot(j, POLE), heart = .5 + .5 * dot(normalize(j - b * POLE), HEART);
  float wide = mix(.1, .24, heart);
  float glow = exp(-b * b / (wide * wide)) * (.3 + .7 * heart) * (.35 + 1.1 * fbm(j * 7.));
  glow -= .55 * heart * exp(-pow((b + .015) / .035, 2.)) * fbm(j * 13. + 4.);
  c += max(glow, 0.) * vec3(.56, .6, .78) * .34 * (1. - dusk) * (1. - .8 * low);

  float side = dot(normalize(h.xy + 1e-5), normalize(sun.xy + 1e-5)) * .5 + .5;
  c += dusk * (1. - day) * (vec3(.07, .12, .3) * (.3 + .7 * low) + vec3(1., .42, .16) * pow(side, 3.) * low * .6);
  c = mix(c, mix(vec3(.13, .33, .74), vec3(.62, .77, .95), low), day * .93);
  float off = acos(clamp(dot(h, sun), -1., 1.));
  c += vec3(1., .9, .68) * (smoothstep(.014, .009, off) + .3 * exp(-off * 9.) * smoothstep(-.1, .05, sun.z));

  float rim = .012 * noise(vec3(normalize(h.xy + 1e-5) * 9., 3.)) + .004;
  if (alt < rim) {
    vec3 soil = mix(vec3(.018, .022, .028), vec3(.04, .046, .055), exp((alt - rim) * 7.)) + day * vec3(.1, .13, .08);
    c = mix(c * .5, soil, earth);
  }
  c += (vec3(.1, .12, .18) + dusk * vec3(.25, .16, .1)) * exp(-abs(alt - rim) * 70.) * .35;
  result = vec4(c, 1.);
}`;

const STAR_VERT = `#version 300 es
precision highp float;
in vec3 p; in vec3 v; in vec2 m; // parsec, parsec a year, absolute magnitude and colour
uniform float years, zoom, earth, dim, limit, dots;
uniform mat3 view, ground; // camera <- J2000, horizon <- J2000
uniform vec2 size;
out vec4 tint;
out float halo;

vec3 hue(float ci) {
  vec3 blue = vec3(.6, .73, 1.), white = vec3(1., .98, .95), gold = vec3(1., .86, .6), red = vec3(1., .64, .4);
  return ci < .3 ? mix(blue, white, smoothstep(-.3, .3, ci)) : ci < 1. ? mix(white, gold, smoothstep(.3, 1., ci)) : mix(gold, red, smoothstep(1., 1.8, ci));
}

void main() {
  vec3 q = p + v * years;
  float far = length(q);
  vec3 u = q / far, c = view * u;
  float alt = (ground * u).z;
  float mag = m.x + 5. * log(far / 10.) / 2.302585;
  mag += earth * .16 * (1. / max(alt + .03, .05) - 1.) * step(0., alt); // the air near the horizon dims them
  float seen = mix(1., smoothstep(.006, .03, alt), earth) * smoothstep(limit + .5, limit - .5, mag);
  float bright = pow(10., -.2 * mag);
  float alpha = clamp(.42 + 1.5 * bright, 0., 1.) * seen * dim;
  gl_PointSize = dots * (.8 + 3. * pow(bright, .85)) * 6.;
  halo = clamp(bright, .15, 1.6);
  tint = vec4(hue(m.y), alpha);
  gl_Position = c.z < ${BEHIND.toFixed(2)} || alpha < .012 ? vec4(2., 2., 2., 1.) : vec4(4. * c.xy / (1. + c.z) * zoom / size, 0., 1.);
}`;

const STAR_FRAG = `#version 300 es
precision highp float;
in vec4 tint;
in float halo;
out vec4 result;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float light = smoothstep(.37, .2, d) + halo * .34 * pow(max(0., 1. - d), 3.);
  result = vec4(tint.rgb * tint.a * light, 0.);
}`;

function program(gl, vert, frag) {
  const prog = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(prog, shader);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(prog, i);
    at[name] = gl.getUniformLocation(prog, name);
  }
  return { prog, at };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {Float32Array} stars 8 numbers per star, see scripts/sky-data.mjs
 */
export function createSky(canvas, stars) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) throw new Error('WebGL2 is not available');
  const back = program(gl, BACK_VERT, BACK_FRAG);
  const star = program(gl, STAR_VERT, STAR_FRAG);

  const whole = gl.createVertexArray();
  gl.bindVertexArray(whole);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(back.prog, 'a'));
  gl.vertexAttribPointer(gl.getAttribLocation(back.prog, 'a'), 2, gl.FLOAT, false, 0, 0);

  const points = gl.createVertexArray();
  gl.bindVertexArray(points);
  const data = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, data);
  gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
  [['p', 3, 0], ['v', 3, 12], ['m', 2, 24]].forEach(([name, n, offset]) => {
    const where = gl.getAttribLocation(star.prog, name);
    gl.enableVertexAttribArray(where);
    gl.vertexAttribPointer(where, n, gl.FLOAT, false, 32, offset);
  });
  gl.bindVertexArray(null);
  const count = stars.length / 8;

  return {
    /**
     * @param scene from sceneOf()
     * @param {{zoom: number, earth: number, limit: number}} look zoom in CSS pixels, earth 0..1 how solid the ground is,
     *   limit the faintest magnitude drawn
     */
    show(scene, { zoom, earth, limit }) {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      const W = Math.round(canvas.clientWidth * d);
      const H = Math.round(canvas.clientHeight * d);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
      const day = Math.min(1, Math.max(0, (scene.sun[2] + 0.09) / 0.29));

      gl.disable(gl.BLEND);
      gl.useProgram(back.prog);
      gl.uniform2f(back.at.size, W, H);
      gl.uniform1f(back.at.zoom, zoom * d);
      gl.uniform1f(back.at.earth, earth);
      gl.uniformMatrix3fv(back.at.out_, true, flip(scene.cam));
      gl.uniformMatrix3fv(back.at.sky, true, flip(scene.ground));
      gl.uniform3fv(back.at.sun, scene.sun);
      gl.bindVertexArray(whole);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(star.prog);
      gl.uniform2f(star.at.size, W, H);
      gl.uniform1f(star.at.zoom, zoom * d);
      gl.uniform1f(star.at.earth, earth);
      gl.uniform1f(star.at.years, scene.years);
      gl.uniform1f(star.at.dim, 1 - 0.93 * day * day * (3 - 2 * day));
      gl.uniform1f(star.at.limit, limit);
      gl.uniform1f(star.at.dots, d * Math.min(1.5, Math.max(0.85, (zoom / 420) ** 0.3)));
      gl.uniformMatrix3fv(star.at.view, true, scene.view);
      gl.uniformMatrix3fv(star.at.ground, true, scene.ground);
      gl.bindVertexArray(points);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteBuffer(corners);
      gl.deleteBuffer(data);
      gl.deleteVertexArray(whole);
      gl.deleteVertexArray(points);
      gl.deleteProgram(back.prog);
      gl.deleteProgram(star.prog);
    },
  };
}
