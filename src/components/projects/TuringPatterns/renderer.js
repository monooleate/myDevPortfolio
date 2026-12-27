// The reaction on the graphics card: two textures take turns, each pixel holds
// U in red and V in green. A second small program colours the result.

import { DIFFUSION, MAP } from './gray.js';

const VERT = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

const STEP = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D tex; uniform vec2 px, fk; uniform bool map;
uniform vec4 brush; uniform vec2 brushTo; uniform float ratio;
float line(vec2 q, vec2 a, vec2 b){ vec2 d=b-a; float t=clamp(dot(q-a,d)/max(dot(d,d),1e-9),0.,1.); return length(q-a-d*t); }
void main(){
  vec2 c = texture(tex,uv).rg;
  vec2 lap = .2*(texture(tex,uv+vec2(px.x,0.)).rg+texture(tex,uv-vec2(px.x,0.)).rg+texture(tex,uv+vec2(0.,px.y)).rg+texture(tex,uv-vec2(0.,px.y)).rg)
    +.05*(texture(tex,uv+px).rg+texture(tex,uv-px).rg+texture(tex,uv+vec2(px.x,-px.y)).rg+texture(tex,uv+vec2(-px.x,px.y)).rg)-c;
  vec2 r = map ? vec2(mix(${MAP.f0},${MAP.f1},uv.y), mix(${MAP.k0},${MAP.k1},uv.x)) : fk;
  float eat = c.r*c.g*c.g;
  vec2 n = c + vec2(${(DIFFUSION.u * 4).toFixed(4)}*lap.r-eat+r.x*(1.-c.r), ${(DIFFUSION.v * 4).toFixed(4)}*lap.g+eat-(r.x+r.y)*c.g);
  if(brush.w!=0.){
    vec2 k=vec2(ratio,1.);
    float d=line(uv*k,brush.xy*k,brushTo*k);
    if(d<brush.z) n = brush.w>0. ? vec2(.4,.35) : vec2(1.,0.);
  }
  o = vec4(clamp(n,0.,1.),0.,1.);
}`;

const SHOW = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 o;
uniform sampler2D tex; uniform vec2 px; uniform vec3 pal[4]; uniform float relief;
float v(vec2 q){ return texture(tex,q).g; }
void main(){
  float a = v(uv);
  float t = smoothstep(.06,.34,a);
  vec3 c = t<.4 ? mix(pal[0],pal[1],t/.4) : t<.75 ? mix(pal[1],pal[2],(t-.4)/.35) : mix(pal[2],pal[3],(t-.75)/.25);
  vec2 g = vec2(v(uv+vec2(px.x,0.))-v(uv-vec2(px.x,0.)), v(uv+vec2(0.,px.y))-v(uv-vec2(0.,px.y)));
  c += relief*dot(g,vec2(-.7,.7));
  o = vec4(c,1.);
}`;

// skin -> four colours from "no V" to "full of V"
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
export const SKINS = {
  zebra: { colours: ['#f4f1ea', '#c9c4ba', '#3b3836', '#161514'], relief: 0.5 },
  leopard: { colours: ['#e8b35e', '#d0903d', '#5b3317', '#23120a'], relief: 0.6 },
  giraffe: { colours: ['#a5592a', '#b96f3a', '#ecd3a2', '#f7e8c6'], relief: 0.7 },
  cells: { colours: ['#071c2c', '#0d4a5e', '#35b6a5', '#d8ffe9'], relief: 1.2 },
  coral: { colours: ['#06243f', '#7a2f5d', '#f0635a', '#ffd9b8'], relief: 1.4 },
  waves: { colours: ['#0b1030', '#2a3a9c', '#48b7e8', '#eaffff'], relief: 0.8 },
};

function program(gl, frag) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, 'p');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

/** Throws if WebGL 2 with float textures is not there. */
export function createReaction(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) throw new Error('no float textures');
  const linear = Boolean(gl.getExtension('OES_texture_float_linear'));
  const next = program(gl, STEP);
  const show = program(gl, SHOW);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const sheets = [0, 1].map(() => ({ tex: gl.createTexture(), fb: gl.createFramebuffer() }));
  let front = 0;
  const me = { w: 0, h: 0 };

  /** A new field of w × h cells with `drops` random drops of V in it. */
  me.seed = (w, h, drops) => {
    me.w = w;
    me.h = h;
    const data = new Float32Array(w * h * 4);
    for (let i = 0; i < data.length; i += 4) data[i] = 1;
    for (let k = 0; k < drops; k++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const r = 3 + Math.random() * 5;
      for (let y = Math.floor(cy - r); y <= cy + r; y++) {
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
          const i = (((y + h) % h) * w + ((x + w) % w)) * 4;
          data[i] = 0.4;
          data[i + 1] = 0.35;
        }
      }
    }
    for (const s of sheets) {
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data);
      const filter = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tex, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer');
    }
  };
  /** brush: { from: [x, y], to: [x, y], size, erase } in 0..1 from the bottom left. */
  me.run = (steps, { f, k, map, brush }) => {
    gl.useProgram(next.p);
    gl.viewport(0, 0, me.w, me.h);
    gl.uniform2f(next.at.px, 1 / me.w, 1 / me.h);
    gl.uniform2f(next.at.fk, f, k);
    gl.uniform1i(next.at.map, map ? 1 : 0);
    gl.uniform1f(next.at.ratio, me.w / me.h);
    for (let i = 0; i < steps; i++) {
      const b = i === 0 ? brush : null;
      gl.uniform4f(next.at.brush, b ? b.from[0] : 0, b ? b.from[1] : 0, b ? b.size : 0, b ? (b.erase ? -1 : 1) : 0);
      gl.uniform2f(next.at.brushTo, b ? b.to[0] : 0, b ? b.to[1] : 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[1 - front].fb);
      gl.bindTexture(gl.TEXTURE_2D, sheets[front].tex);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      front = 1 - front;
    }
  };
  me.show = (skin) => {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * d);
    const h = Math.round(canvas.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const { colours, relief } = SKINS[skin];
    gl.useProgram(show.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, sheets[front].tex);
    gl.uniform2f(show.at.px, 1 / me.w, 1 / me.h);
    gl.uniform3fv(show.at.pal, colours.flatMap(hex));
    gl.uniform1f(show.at.relief, relief);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  me.dispose = () => {
    for (const s of sheets) {
      gl.deleteTexture(s.tex);
      gl.deleteFramebuffer(s.fb);
    }
    gl.deleteProgram(next.p);
    gl.deleteProgram(show.p);
  };
  return me;
}
