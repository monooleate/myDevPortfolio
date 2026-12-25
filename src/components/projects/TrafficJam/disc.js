// The main picture. Two stacked canvases:
//  - WebGL 2: the past of the ring, wound up in polar coordinates. The angle is
//    the place on the road, the radius is time: now at the rim, SPAN seconds
//    ago at the inner edge. A jam that drifts backwards draws a spiral.
//  - 2D: the road and the cars. This one alone is enough if WebGL is missing.

import { CAR, RING } from './idm.js';
import { ROW_DT, ROW_H, ROW_W, SPAN, TOP_SPEED } from './recorder.js';
import { css, rampTexels, speedColour } from './colours.js';

// Radii as fractions of half the canvas size.
const OUT = 0.985;
const ROAD_IN = 0.885;
const HIST_OUT = 0.865;
export const HIST_IN = 0.3;
const LANE = (OUT + ROAD_IN) / 2;

const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D rows, ramp;
uniform vec2 size;
uniform float head, since, have, scale, dark;
out vec4 o;
const float TAU = 6.28318530718;
void main(){
  vec2 p = (gl_FragCoord.xy * 2. - size) / min(size.x, size.y);
  float r = length(p), px = 2. / min(size.x, size.y);
  float u = atan(p.y, p.x) / TAU;
  float age = (${HIST_OUT} - r) / ${(HIST_OUT - HIST_IN).toFixed(4)} * ${SPAN.toFixed(1)};
  // half a texel off the newest row, so that filtering never reaches unwritten ones
  float row = head - .5 - max(age - since, 0.) / ${ROW_DT};
  float v = textureLod(rows, vec2(u, row / ${ROW_H.toFixed(1)}), 0.).r * scale;
  vec3 c = textureLod(ramp, vec2(clamp(v, .002, .998), .25 + .5 * dark), 0.).rgb;
  float slow = 1. - smoothstep(.0, .5, v);
  float t = clamp(age / ${SPAN.toFixed(1)}, 0., 1.);
  // a faint groove every 30 s travels inwards like on a record
  float g = abs(fract((head * ${ROW_DT} + since - age) / 30. + .5) - .5) * 30. * ${((HIST_OUT - HIST_IN) / SPAN).toFixed(6)};
  g = 1. - smoothstep(0., 1.6 * px, g);
  float edge = smoothstep(0., 2. * px, ${HIST_OUT} - r) * smoothstep(0., 2. * px, r - ${HIST_IN.toFixed(4)});
  edge *= 1. - smoothstep(have - 1.5, have, age);
  if (dark > .5) { // jams glow
    float light = mix(.3, 1.2, slow) * mix(1., .4, t) * (1. + .55 * g);
    c = sqrt(1. - exp(-c * c * light * 1.5));
  } else { // jams are ink on pale paper
    c = mix(vec3(.875, .915, .985), c, mix(.12, 1., slow) * mix(1., .5, t));
    c *= 1. - .07 * g;
  }
  o = vec4(c, 1.) * edge;
}`;

function createHistory(canvas) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const U = Object.fromEntries(['rows', 'ramp', 'size', 'head', 'since', 'have', 'scale', 'dark'].map((n) => [n, gl.getUniformLocation(program, n)]));
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const texture = (unit, wrap) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
  };
  texture(1, gl.CLAMP_TO_EDGE);
  // two rows: the light page's scale, then the dark one's
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...rampTexels(false), ...rampTexels(true)]));
  texture(0, gl.REPEAT); // stays the active one: rows are uploaded to it
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ROW_W, ROW_H, 0, gl.RED, gl.UNSIGNED_BYTE, null);
  gl.uniform1i(U.rows, 0);
  gl.uniform1i(U.ramp, 1);

  let sent = 0;
  let epoch = -1;
  return {
    draw(rec, v0, dark) {
      if (epoch !== rec.epoch) { epoch = rec.epoch; sent = 0; }
      for (let i = Math.max(sent, rec.count - ROW_H); i < rec.count; i++) {
        const y = i % ROW_H;
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, ROW_W, 1, gl.RED, gl.UNSIGNED_BYTE, rec.rows, y * ROW_W);
      }
      sent = rec.count;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.size, canvas.width, canvas.height);
      gl.uniform1f(U.head, rec.count);
      gl.uniform1f(U.since, rec.since);
      gl.uniform1f(U.have, rec.count * ROW_DT);
      gl.uniform1f(U.scale, TOP_SPEED / v0);
      gl.uniform1f(U.dark, dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

const NIGHT = { road: '#1b2029', kerb: '#ffffff66', smart: [255, 255, 255], glass: '#0a0d14b8', glow: 9 };
const DAY = { road: '#dbe0ea', kerb: '#7d879b', smart: [18, 22, 31], glass: '#ffffffc4', glow: 0 };

function drawRoad(canvas, ring, d, dark) {
  const look = dark ? NIGHT : DAY;
  const g = canvas.getContext('2d');
  const R = Math.min(canvas.width, canvas.height) / 2;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.translate(canvas.width / 2, canvas.height / 2);

  const circle = (r, width, style, dash = []) => {
    g.beginPath();
    g.arc(0, 0, r * R, 0, 2 * Math.PI);
    g.lineWidth = width;
    g.strokeStyle = style;
    g.setLineDash(dash);
    g.stroke();
  };
  circle(LANE, (OUT - ROAD_IN) * R, look.road);
  circle(OUT - 0.008, 1.2 * d, look.kerb);
  circle(ROAD_IN + 0.008, 1.2 * d, look.kerb);

  // To scale along the road; width drawn to match the length.
  const perMetre = (2 * Math.PI * LANE * R) / RING;
  const L = CAR * perMetre;
  const W = Math.min(1.9 * perMetre, (OUT - ROAD_IN) * R * 0.62);
  const smartId = ring.smart ? ring.smartId() : -1;
  for (const c of ring.cars) {
    // x is the front bumper; anticlockwise on screen
    const angle = (-2 * Math.PI * (c.x - CAR / 2)) / RING;
    const smart = c.id === smartId;
    const col = smart ? look.smart : speedColour(c.v / ring.params.v0, dark);
    g.save();
    g.rotate(angle);
    g.translate(LANE * R, 0);
    g.rotate(-Math.PI / 2); // +x is now the driving direction

    if (dark) { // headlights
      const beam = g.createLinearGradient(L / 2, 0, L * 1.35, 0);
      beam.addColorStop(0, '#fff6d855');
      beam.addColorStop(1, '#fff6d800');
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(L / 2, -W * 0.36);
      g.lineTo(L * 1.35, -W * 0.7);
      g.lineTo(L * 1.35, W * 0.7);
      g.lineTo(L / 2, W * 0.36);
      g.fill();
    }

    g.fillStyle = css(col);
    g.shadowColor = css(col, 0.9);
    g.shadowBlur = (smart ? 22 : look.glow) * d;
    g.beginPath();
    g.roundRect(-L / 2, -W / 2, L, W, W * 0.34);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = look.glass; // windows
    g.beginPath();
    g.roundRect(-L * 0.24, -W * 0.36, L * 0.46, W * 0.72, W * 0.2);
    g.fill();
    if (c.acc < -0.4 || c.v < 0.05) { // brake lights
      g.fillStyle = '#ff1f3d';
      g.shadowColor = '#ff1f3d';
      g.shadowBlur = (c.brake > 0 ? 30 : 12) * d;
      for (const y of [-W * 0.42, W * 0.18]) g.fillRect(-L / 2 - 1.5 * d, y, 3 * d, W * 0.24);
    }
    g.restore();
  }
}

export function createDisc(glCanvas, roadCanvas) {
  let history = null;
  const start = () => {
    try {
      history = createHistory(glCanvas);
    } catch (e) {
      console.error(e);
    }
  };
  // Phones may take the graphics context away in the background and give it back.
  const onLost = (e) => {
    e.preventDefault();
    history = null;
  };
  glCanvas.addEventListener('webglcontextlost', onLost);
  glCanvas.addEventListener('webglcontextrestored', start);
  start();
  let d = 1;
  return {
    resize() {
      d = Math.min(window.devicePixelRatio || 1, 2);
      for (const c of [glCanvas, roadCanvas]) {
        c.width = Math.round(c.clientWidth * d);
        c.height = Math.round(c.clientHeight * d);
      }
    },
    draw(ring, rec, dark) {
      if (!roadCanvas.width) return;
      history?.draw(rec, ring.params.v0, dark);
      drawRoad(roadCanvas, ring, d, dark);
    },
    /** The car under a point of the road (CSS pixels from the canvas corner). */
    carAt(ring, px, py) {
      const x = px - roadCanvas.clientWidth / 2;
      const y = py - roadCanvas.clientHeight / 2;
      const r = (2 * Math.hypot(x, y)) / Math.min(roadCanvas.clientWidth, roadCanvas.clientHeight);
      if (r < ROAD_IN - 0.05) return null;
      const at = ((-Math.atan2(y, x) / (2 * Math.PI)) * RING + RING + CAR / 2) % RING;
      const off = (c) => Math.abs(((c.x - at + 1.5 * RING) % RING) - RING / 2);
      return ring.cars.reduce((a, b) => (off(b) < off(a) ? b : a));
    },
    dispose() {
      glCanvas.removeEventListener('webglcontextlost', onLost);
      glCanvas.removeEventListener('webglcontextrestored', start);
    },
  };
}
