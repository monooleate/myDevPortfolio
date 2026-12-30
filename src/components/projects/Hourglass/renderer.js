// The hourglass on the graphics card. One texture holds the filling order of the
// cells, so moving through time only changes two numbers: how many grains are in
// the upper and in the lower bulb. A second program draws the falling grains.

import { GLASS } from './sand.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const f = (v) => (Number.isInteger(v) ? `${v}.` : String(v));

const SCENE = `#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform sampler2D order;
uniform vec2 res, mid, cam, mine;
uniform float scale, dead, alive, time, dark, grain;
uniform vec3 bg;
uniform float eras[4];
// ahead: 0 = today or the past, 1 = the future, where today's people get a colour of
// their own. still: how many of them are left above. turn … last: the sand that falls
// from now on, mix: the share of today's people in it.
uniform float ahead, still, turn, last, mixed[16];
const vec2 G = vec2(${f(GLASS.w)}, ${f(GLASS.h)});
const float NX = ${f(GLASS.x)}, NY = ${f(GLASS.neck)}, BULB = ${f(GLASS.bulb)}, HALF = ${f(GLASS.half)}, HOLE = ${f(GLASS.hole)};

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float halfw(float u){
  float w = HOLE + (HALF-HOLE)*pow(max(0.,sin(min(1.,u*1.04)*1.5707963)),.86);
  return u>.95 ? w - 30.*pow((u-.95)/.05,2.4) : w;
}
// the age of the layers in colour: night, clay, embers, honey
vec3 tone(float n){
  vec3 c = mix(vec3(.235,.145,.27), vec3(.42,.18,.29), smoothstep(0.,eras[0]*1.3,n));
  c = mix(c, vec3(.62,.27,.25), smoothstep(eras[0],eras[0]+.45*(eras[1]-eras[0]),n));
  c = mix(c, vec3(.79,.385,.21), smoothstep(eras[0]+.35*(eras[1]-eras[0]),eras[1],n));
  c = mix(c, vec3(.88,.545,.24), smoothstep(eras[1],eras[2],n));
  c = mix(c, vec3(.945,.695,.35), smoothstep(eras[2],eras[3],n));
  return mix(c, vec3(1.,.86,.58), smoothstep(eras[3],eras[3]+13000.,n));
}
// today's people, and those born after them
vec3 later(bool ours, float h){
  if(dark>.5) return ours ? mix(vec3(.12,.50,.60), vec3(.45,.84,.85), h) : mix(vec3(.66,.58,.56), vec3(.93,.86,.80), h);
  return ours ? mix(vec3(.02,.36,.43), vec3(.10,.56,.60), h) : mix(vec3(.70,.60,.56), vec3(.88,.79,.72), h);
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y-gl_FragCoord.y);
  vec2 q = (px-mid)/scale + cam;          // in cells
  vec2 d = q - vec2(NX,NY);
  float u = abs(d.y)/BULB, w = halfw(min(u,1.)), ax = abs(d.x);
  bool within = u<1. && ax<w;
  float px1 = 1./scale;                   // one screen pixel in cells

  // the light of the living, right above the neck
  float fill = clamp(alive/8300.,0.,1.);
  vec2 lamp = d - vec2(0.,-34.);
  float glow = exp(-dot(lamp,lamp)/(2.*mix(3600.,15000.,fill)));
  float wide = exp(-dot(lamp,lamp)/(2.*62000.));
  float fade = smoothstep(0.,70.*grain,min(px.y,res.y-px.y)); // melts into the page
  float close = smoothstep(1.6,5.,scale/grain);
  glow *= fade*(1.-.55*close); wide *= fade*(1.-.4*close);
  vec3 c = bg;
  if(dark>.5) c += vec3(.36,.19,.08)*glow*(.25+.5*fill) + vec3(.10,.045,.04)*wide;
  else c = mix(c, vec3(1.,.93,.78), .75*wide);

  // the table: light gathered by the glass, and the shadow of its foot
  float gy = d.y - (BULB+15.);
  if(gy>0.){
    float s = fade*exp(-pow(d.x/(250.+gy*1.4),2.)*1.6);
    if(dark>.5) c += vec3(.36,.19,.09)*s*exp(-gy/22.)*.8*fill + vec3(.10,.05,.03)*s*exp(-gy/60.);
    else { c = mix(c, vec3(.42,.30,.24), .5*s*exp(-gy/16.)); c = mix(c, vec3(1.,.80,.48), .55*fade*exp(-pow((d.x-70.-gy*1.5)/80.,2.))*exp(-gy/45.)); }
  }

  if(within){
    float edge = w-ax;
    float rim = pow(clamp(ax/w,0.,1.),7.);
    c = dark>.5 ? c*.92+vec3(.030,.024,.026)+vec3(.10,.085,.075)*rim : mix(c, vec3(.80,.85,.86), .16+.4*rim);
    // every other row is shifted by half a grain, as grains really lie
    vec2 g = vec2(q.x+.5*mod(floor(q.y),2.)-.25, q.y);
    ivec2 cell = ivec2(floor(g));
    float n = (cell.x>=0 && cell.y>=0 && cell.x<int(G.x) && cell.y<int(G.y)) ? texelFetch(order,cell,0).r : 0.;
    for(int i=1;i<4 && n==0.;i++) n = texelFetch(order,clamp(cell-ivec2(i*int(sign(d.x)),0),ivec2(0),ivec2(G)-1),0).r; // no gap along the wall
    float h1 = hash(vec2(cell)), h2 = hash(vec2(cell)+71.7);
    vec2 in1 = fract(g)-.5-(vec2(h1,h2)-.5)*.16;
    float ball = smoothstep(2.4,5.,scale/grain); // seen from near, every grain is a small ball
    float r = length(in1)/(.42+.13*fract(h1*7.3));
    float body = mix(1., smoothstep(1.,1.-2.2*px1,r), ball);
    float lit = mix(1., .52+.62*clamp(dot(vec3(in1*2.,sqrt(max(0.,1.-r*r))),normalize(vec3(-.45,-.6,.66))),0.,1.)+.5*pow(clamp(1.-length(in1+vec2(.14,.17))*5.,0.,1.),2.), ball);
    vec3 s = vec3(0.), gap = s; bool isSand = false; // gap: the shade between two grains, the same all around
    if(n>0. && n<=dead){
      isSand = true;
      float seam = 1.;
      for(int i=0;i<4;i++) seam = min(seam, .58+.42*smoothstep(120.,420.,abs(n-eras[i])));
      vec3 hue = tone(n);
      if(ahead>0. && n>turn){
        seam = min(seam, .5+.5*smoothstep(120.,420.,n-turn));
        hue = mix(hue, later(hash(vec2(cell)+13.1)<mixed[int(clamp((n-turn)/(last-turn)*16.,0.,15.))], h2), ahead);
      }
      float l = (.70+.52*h1)*seam*(.50+.50*smoothstep(0.,48.,edge));
      l *= 1.+.34*exp(-(dead-n)/1500.);
      l *= 1.+.45*glow*fill;
      s = hue*l;
      gap = s*.92/(.70+.52*h1);
      s += vec3(1.,.86,.62)*step(.9955,h2)*(.35+.35*sin(time*1.3+h1*60.))*(dark>.5?1.:.6);
    } else if(n<0. && -n<=alive){
      isSand = true;
      float a = -n/max(alive,1.);
      s = mix(mix(vec3(.93,.55,.20), vec3(1.,.88,.60), pow(a,1.3)), later(-n<=still, h2), ahead)*(.80+.34*h1)*(.72+.28*smoothstep(0.,26.,edge));
      gap = s*.97/(.80+.34*h1);
      s += vec3(1.,.93,.75)*step(.985,h2)*(.25+.25*sin(time*2.+h1*60.));
      s *= dark>.5 ? 1.12 : 1.;
    }
    if(isSand) c = dark>.5 ? mix(gap*.34, s*lit, body) : mix(mix(gap,vec3(1.,.9,.72),.12)*.62, s*mix(1.,1.18,ball)*lit, body);
    // reflections of a window on the glass
    float x = d.x/w;
    float band = smoothstep(.035,.0,abs(x+.83))*smoothstep(.16,.3,u)*smoothstep(.86,.62,u);
    float thin = smoothstep(.012,.0,abs(x-.90))*smoothstep(.25,.4,u)*smoothstep(.8,.6,u);
    c += (dark>.5?vec3(.24,.225,.21):vec3(.42))*(band*(d.y<0.?1.:.62)+thin*.7);
  }
  // the wall of the glass
  if(u<1.01){
    float t = ax-w, th = 3.2;
    float wall = smoothstep(-th-px1,-th+px1,t)*smoothstep(px1,-px1,t);
    float side = d.x<0. ? 1. : .62;
    vec3 g = dark>.5 ? mix(vec3(.30,.25,.23),vec3(1.,.93,.84),side*(.45+.4*smoothstep(0.,.6,u))+.25*glow) : mix(vec3(.38,.44,.46),vec3(.62,.70,.72),side*.6);
    c = mix(c, g, wall*(dark>.5?.72:.8));
  }
  // brass plates
  float py = abs(d.y)-BULB, half1 = HALF+28.;
  vec2 b = abs(vec2(d.x, py-7.))-vec2(half1-6.,1.);
  float plate = length(max(b,0.))+min(max(b.x,b.y),0.)-6.;
  if(plate<px1){
    float x = d.x/half1;
    float m = .30+.85*exp(-pow((x+.42)/.17,2.))+.35*exp(-pow((x-.5)/.25,2.))-.18*x*x;
    float v = 1.-.5*smoothstep(-1.,1.,(py-7.)/7.*sign(d.y));
    vec3 k = mix(vec3(.26,.15,.09), vec3(.96,.72,.42), m)*(.55+.6*v);
    c = mix(c, k, smoothstep(px1,-px1,plate)*(dark>.5?.86:.95));
  }
  // "this is you": a cool star among the warm grains
  if(mine.x>0.){
    vec2 e = (q-mine-vec2(.75-.5*mod(mine.y,2.),.5))*scale/grain;
    float dist = length(e), beat = .5+.5*sin(time*2.2);
    vec3 star = dark>.5 ? vec3(.72,.93,1.) : vec3(.02,.30,.62);
    float ray = exp(-abs(e.x)*.9)*exp(-abs(e.y)/9.)+exp(-abs(e.y)*.9)*exp(-abs(e.x)/9.);
    c = mix(c, vec3(.03,.10,.18), (dark>.5?.55:0.)*smoothstep(17.,9.,dist));
    c = mix(c, vec3(1.), (dark>.5?0.:.8)*smoothstep(15.,11.,dist));
    c = mix(c, star, clamp(ray*(.7+.5*beat),0.,1.));
    c = mix(c, star, smoothstep(1.6,.4,abs(dist-(13.+3.*beat)))*.95);
    c = mix(c, dark>.5?vec3(1.):star, smoothstep(4.,2.8,dist));
  }
  c += (hash(px)-.5)/255.;                // no visible steps in the dark
  o = vec4(c,1.);
}`;

const POINT_VERT = `#version 300 es
in vec2 p; in vec4 look; uniform vec2 res, mid, cam; uniform float scale, size; out vec4 v;
void main(){
  vec2 s = (p-cam)*scale+mid;
  gl_Position = vec4(s.x/res.x*2.-1., 1.-s.y/res.y*2., 0., 1.);
  gl_PointSize = max(1.5, size*scale*(.8+look.w*.4)); v = look;
}`;
const POINT = `#version 300 es
precision highp float; in vec4 v; out vec4 o; uniform float ball;
void main(){
  vec2 e = gl_PointCoord*2.-1.; float r = dot(e,e);
  if(ball>.5 && r>1.) discard;
  float l = ball>.5 ? .55+.6*clamp(dot(vec3(e,sqrt(max(0.,1.-r))),normalize(vec3(-.45,-.6,.66))),0.,1.) : 1.;
  o = vec4(v.rgb*l,1.);
}`;

function program(gl, vert, frag, names) {
  const p = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    gl.deleteShader(s);
  }
  names.forEach((name, i) => gl.bindAttribLocation(p, i, name));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader');
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return { p, at };
}

const BIG = 4.2e6; // most pixels drawn per frame

/** Throws if WebGL 2 is not there. */
export function createGlass(canvas, order) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('no WebGL 2');
  const scene = program(gl, VERT, SCENE, ['p']);
  const points = program(gl, POINT_VERT, POINT, ['p', 'look']);
  const tri = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, tri);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const flying = gl.createBuffer();
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, GLASS.w, GLASS.h, 0, gl.RED, gl.FLOAT, order);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  /**
   * view: { x, y } screen place (CSS px) of the cell { cx, cy }, and `zoom` in CSS px
   * per cell. For a picture to be saved, size: its width and height, then all of these
   * are in its own pixels. list: falling grains as x, y, r, g, b, size.
   */
  const show = (view, { dead, alive, eras, mine, bg, dark, time, future }, list) => {
    const [cw, ch] = view.size ?? [canvas.clientWidth, canvas.clientHeight];
    const d = view.size ? 1 : Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(BIG / (cw * ch)));
    const w = Math.round(cw * d);
    const h = Math.round(ch * d);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    const camera = ({ at }) => {
      gl.uniform2f(at.res, w, h);
      gl.uniform2f(at.mid, view.x * d, view.y * d);
      gl.uniform2f(at.cam, view.cx, view.cy);
      gl.uniform1f(at.scale, view.zoom * d);
    };
    gl.useProgram(scene.p);
    camera(scene);
    const { at } = scene;
    gl.uniform1f(at.dead, dead);
    gl.uniform1f(at.alive, alive);
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.dark, dark ? 1 : 0);
    gl.uniform1f(at.grain, view.grain ?? d);
    gl.uniform1fv(at.eras, eras);
    gl.uniform1f(at.ahead, future.ahead);
    gl.uniform1f(at.still, future.still);
    gl.uniform1f(at.turn, future.turn);
    gl.uniform1f(at.last, future.last);
    gl.uniform1fv(at.mixed, future.mixed);
    gl.uniform3fv(at.bg, bg);
    gl.uniform2fv(at.mine, mine ?? [-1, -1]);
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.enableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!list.length) return;
    gl.useProgram(points.p);
    camera(points);
    gl.uniform1f(points.at.size, 1);
    gl.uniform1f(points.at.ball, view.zoom * d > 4 ? 1 : 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, flying);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8);
    gl.drawArrays(gl.POINTS, 0, list.length / 6);
  };
  const dispose = () => {
    gl.deleteTexture(tex);
    for (const b of [tri, flying]) gl.deleteBuffer(b);
    for (const { p } of [scene, points]) gl.deleteProgram(p);
  };
  return { show, dispose };
}
