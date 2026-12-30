// Sky, ground and road in one WebGL2 fragment shader. Everything that stands
// beside the road is drawn over it by things.js with the same perspective.
import { DEPTH, POINTS } from './road.js';

const NUMBERS = ['fog', 'road', 'space', 'stars', 'first', 'galaxy', 'lava', 'seaL', 'seaR', 'green', 'dry', 'ridge', 'wood', 'cloud', 'moon', 'sun', 'sunY', 'sunX', 'sunR', 'giant', 'ember', 'flash', 'lamp'];

const VERT = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 result;
uniform vec2 size;
uniform float hz, cx, rw, fall, time, odo, shift, roll, bend[${POINTS}];
uniform vec3 top, low, ground;
uniform float ${NUMBERS.join(', ')};
uniform float stop; // where the road runs into the lake
uniform mat3 flat_; // from the screen onto the piece that is lifted out
uniform vec4 box; // where it ends up: left, right, top, bottom
uniform vec3 wall; // the enlarged centimetre: top, bottom, and where it begins in the strip
uniform vec2 gap; // the hole in the road
uniform float mark, fly, lens, life, mine, unit;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { float n = hash(p); return vec2(n, hash(p + n + 7.1)); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.7; a *= .5; } return s; }

float side(float z) {
  float v = sqrt(clamp(z / ${DEPTH.toFixed(1)}, 0., 1.)) * ${(POINTS - 1).toFixed(1)};
  int i = min(${POINTS - 2}, int(v));
  return mix(bend[i], bend[i + 1], v - float(i));
}

vec3 starLayer(vec2 q, float cells, float share) {
  vec2 c = q * cells, i = floor(c), r = hash2(i);
  if (hash(i + 3.7) > share) return vec3(0);
  float d = length(c - i - .2 - .6 * r) / cells;
  float big = pow(hash(i + 9.1), 7.);
  float light = (.55 + .45 * sin(time * (1. + 2. * r.x) + r.y * 40.)) * smoothstep(.0011 + .0016 * big, .0002, d) + big * .22 * exp(-d * 190.);
  return light * mix(vec3(1., .74, .52), vec3(.68, .8, 1.), smoothstep(.15, .6, r.y));
}
vec3 stars1(vec2 q) {
  vec2 p = q + vec2(shift, 0);
  vec3 c = starLayer(p, 26., .5) + starLayer(p + 3.3, 48., .55) * .8 + starLayer(p + 8.1, 90., .5) * .5;
  // a few big blue ones are the first
  vec2 g = p * 5., i = floor(g), r = hash2(i + 20.);
  float d = length(g - i - .25 - .5 * r) / 5.;
  c += first * step(hash(i + 31.), .42) * vec3(.55, .74, 1.) * (smoothstep(.005, .001, d) + .5 * exp(-d * 60.) + .0016 / (d + .008) * smoothstep(.12, 0., d));
  float band = fbm(p * vec2(3., 3.) + fbm(p * 6.));
  float w = exp(-pow((p.y + .33 + .35 * (p.x - shift) + .1 * sin(p.x * 3.)) * 5., 2.));
  c += galaxy * w * band * band * mix(vec3(.42, .3, .72), vec3(.9, .55, .5), band) * .75;
  return c;
}
vec3 spiral(vec2 q) {
  vec2 p = q - vec2(.1, -.3); p.x += shift * .15;
  float t = -.45; p = mat2(cos(t), sin(t), -sin(t), cos(t)) * p; p.y *= 2.6;
  float r = length(p) / mix(.16, .34, galaxy), a = atan(p.y, p.x);
  if (r > 1.6) return vec3(0);
  float arms = pow(.5 + .5 * cos(2. * a - 7.5 * log(r + .06) + time * .05), 2.2);
  float dust = fbm(p * 26. + a);
  float body = exp(-r * 3.1) * (.25 + 1.5 * arms * (.4 + dust)) * smoothstep(1.5, .7, r);
  vec3 c = body * mix(vec3(1., .78, .56), vec3(.5, .62, 1.), smoothstep(.05, .6, r)) * 1.25;
  c += exp(-r * 13.) * vec3(1.3, 1., .7);
  c += step(.93, hash(floor(p * 330.))) * arms * exp(-r * 2.) * vec3(.9, .8, 1.) * .9;
  c += step(.985, hash(floor(p * 120.) + 5.)) * arms * exp(-r * 2.2) * vec3(1., .35, .5);
  return c;
}
vec3 moonOf(vec2 q, out float cover) {
  vec2 p = (q - vec2(.02, -.31)) / .075;
  float r = length(p); cover = smoothstep(1.02, .98, r) * moon;
  if (r > 1.05) return vec3(0);
  vec3 n = vec3(p, sqrt(max(0., 1. - r * r)));
  float spots = fbm(p * 2.4 + 4.) * .7 + .3 * noise(p * 11.);
  return vec3(1., .82, .68) * (.12 + .95 * max(0., dot(n, normalize(vec3(.75, .35, .45))))) * (.5 + .7 * spots);
}
vec3 sunColour() { return mix(mix(vec3(1., .9, .7), vec3(1., .42, .14), giant), vec3(.8, .9, 1.), ember); }

vec3 sky(vec2 q, bool full) {
  float up = clamp((space > .5 ? abs(q.y) : -q.y) / .62, 0., 1.);
  vec3 c = mix(low, top, pow(up, .62));
  vec2 s = q - vec2(sunX, -sunY);
  float d = length(s);
  if (full && stars > 0.) c += stars1(q) * stars * smoothstep(-.02, .1, -q.y + space);
  if (full && galaxy > 0.) c += spiral(q) * galaxy;
  if (full && moon > 0.) { float m; vec3 l = moonOf(q, m); c = mix(c, l + top * .5, m); }
  if (sun > 0.) {
    vec3 sc = sunColour();
    float out_ = max(0., d - sunR);
    c += sun * sc * ((ember > .5 ? .5 : .85) * exp(-out_ * (ember > .5 ? 26. : 7.)) * .6 + .28 * exp(-out_ * 2.2) * (1. - ember) + .003 / (out_ + .012) * (1. - giant));
    float disc = smoothstep(.0025, -.0025, d - sunR) * sun;
    vec3 face = sc * 1.25;
    if (giant > .02) { vec2 g = s * 7.; float b = fbm(g + fbm(g * 2. + time * .06)); face = mix(sc * 1.2, vec3(1.25, .5, .12) * (.55 + .9 * b), smoothstep(.02, .3, giant)); face *= .75 + .5 * sqrt(max(0., 1. - d * d / (sunR * sunR))); }
    c = mix(c, face, disc);
  }
  if (cloud > 0. && q.y < -.004) {
    vec2 u = vec2(q.x + shift * .5, 1.) / (.06 - q.y);
    float n = fbm(u * vec2(.55, .9) + vec2(time * .012, odo * .003));
    float m = smoothstep(.5, .82, n) * cloud * smoothstep(.0, .07, -q.y) * .8;
    vec3 lit = mix(low * 1.08 + .05, vec3(1., .96, .9), .35) + sunColour() * .35 * exp(-d * 3.) * sun;
    c = mix(c, mix(lit, top * .8 + low * .25, smoothstep(.62, .95, n)), m);
  }
  return c;
}

// hills: height over the horizon
float hill(float x, float f, float seed) { return fbm(vec2(x * f + seed, seed)); }
vec3 ridges(vec2 q, vec3 c) {
  if (ridge <= 0.) return c;
  float x = q.x + shift, y = -q.y;
  float volcano = lava;
  float h1 = .012 + .085 * pow(hill(x, 2.3, 3.), 1.6) + volcano * .06 * pow(hill(x, 5., 8.), 3.);
  float h2 = .002 + .058 * pow(hill(x * 1.25 + shift * .3, 3.6, 11.), 1.8);
  float tree = wood * (.006 + .013 * noise(vec2(x * 90., 2.)) + .01 * noise(vec2(x * 210., 5.)));
  float w = .0012;
  vec3 a = mix(ground * .75, low, .62), b = mix(ground * .55, low, .3);
  c = mix(c, a, smoothstep(w, -w, y - h1) * ridge);
  // glowing tops while the ground is still melting
  c += volcano * vec3(1., .32, .06) * smoothstep(.02, .0, abs(y - h1)) * smoothstep(.055, .09, h1) * .9;
  c = mix(c, b, smoothstep(w, -w, y - h2 - tree) * ridge);
  return c;
}

// asphalt from above, p in CSS pixels
vec3 stones(vec2 p, float cell) {
  vec3 c = vec3(.105, .1, .115), sunDir = normalize(vec3(.75, -.35, .5));
  for (int i = 0; i < 3; i++) {
    vec2 g = p / (cell * (.3 + .35 * float(i))), id = floor(g), at = vec2(0), who = vec2(0); float best = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = id + vec2(x, y), r = hash2(o + 13.7 * float(i));
      vec2 dl = g - o - .15 - .7 * r; float a = r.x * 6.3; dl = mat2(cos(a), sin(a), -sin(a), cos(a)) * dl; dl.y *= 1.25;
      dl *= 1. + .16 * sin(atan(dl.y, dl.x) * 3. + r.y * 9.);
      float d = length(dl) / (.24 + .3 * r.y); if (d < best) { best = d; at = g - o - .15 - .7 * r; who = r; }
    }
    vec3 n = normalize(vec3(-at.x, at.y, .35 + .5 * (1. - best)) + .25 * (noise(mat2(.8, .6, -.6, .8) * g * 9.) - .5));
    vec3 stone = mix(vec3(.17, .165, .19), vec3(.36, .32, .3), who.x * who.y) * (.75 + .5 * noise(g * 5. + who * 30.));
    c = mix(c, c * .55, smoothstep(1.35, .95, best) * .7);
    c = mix(c, stone * (.3 + .95 * max(0., dot(n, sunDir))) * 1.25, smoothstep(1.02, .86, best) * step(.3, who.y));
  }
  return c;
}
// the last 40 cm in the air or on the wall, and its last centimetre under it
vec3 board(vec2 p, vec3 c) {
  vec3 warm = vec3(1., .62, .28);
  float len = box.y - box.x, tall = box.w - box.z;
  vec3 h = flat_ * vec3(p, 1.);
  vec2 u = h.xy / h.z, e = abs(vec2(u.x - .5, u.y * .5)) * 2. - 1.;
  vec2 aa = (abs(flat_[0].xy - u * flat_[0].z) + abs(flat_[1].xy - u * flat_[1].z)) / abs(h.z) * vec2(2., 1.);
  bool near = h.z > 0. && max(e.x, e.y) < 1.; // farther out its plane runs over the horizon
  float in_ = near ? smoothstep(.5, -.5, e.x / aa.x) * smoothstep(.5, -.5, e.y / aa.y) : 0.;
  if (near) {
    float off = length(max(vec2(e.x * len * .5, e.y * tall * .5), 0.));
    float rim = min(-e.x / aa.x, -e.y / aa.y);
    vec2 m = vec2(u.x * len, (u.y * .5 + .5) * tall);
    vec3 a = stones(m, tall * .17) * (.62 + 1.5 * exp((u.x - 1.) * 4.5));
    a += warm * (.26 * exp((u.x - 1.) * 9.) + .05);
    float line = smoothstep(.03, .02, abs(abs(u.y) - .93)) * (.6 + .4 * noise(m * .5));
    a = mix(a, vec3(.93, .9, .82), line * .8);
    c += warm * mark * (.5 * exp(-off * .11) + .12 * exp(-off * .03)) * (1. - in_) * smoothstep(1., .6, max(e.x, e.y));
    c = mix(c, a, in_ * smoothstep(0., .3, fly));
    c += warm * in_ * mark * (1. - smoothstep(0., .4, fly)) * .16;
    c = mix(c, vec3(1., .86, .62), in_ * mark * smoothstep(3.2, 1.6, rim) * mix(1., .55, fly));
  }
  if (lens > 0.) {
    float t = (p.y - box.w) / (wall.x - box.w);
    if (t > 0. && t < lens) {
      float left = mix(wall.z, box.x, t), w = smoothstep(-1., 1., p.x - left) * smoothstep(1., -1., p.x - box.y);
      c = mix(c, warm * .5, w * (.5 - .3 * t));
      c += warm * .55 * (smoothstep(1.6, .4, abs(p.x - left)) + smoothstep(1.6, .4, abs(p.x - box.y))) * (1. - .5 * t);
    }
    float on = smoothstep(.75, 1., lens), high = wall.y - wall.x;
    vec2 d = max(vec2(box.x - p.x, wall.x - p.y), vec2(p.x - box.y, p.y - wall.y));
    float edge = max(d.x, d.y);
    c += warm * on * .3 * exp(-max(edge, 0.) * .1) * step(0., edge);
    vec2 m = vec2(p.x - box.x, p.y - wall.x);
    float x = m.x / len, q = len - m.x;
    vec3 a = stones(m + 500., high * .8) * (.7 + .9 * exp((x - 1.) * 4.)) + warm * .06;
    // one life, and yours
    a = mix(a, mix(warm, vec3(1., .93, .76), exp(-q / life * 1.4)) * (.72 + .8 * a.g), smoothstep(life + 1., life - 1., q) * .9);
    if (mine > 0.) a = mix(a, vec3(.45, .9, 1.), smoothstep(2.4, 1.2, abs(q - max(3., mine))));
    a = mix(a, vec3(1., .86, .62), smoothstep(-2.6, -1.4, edge) * .7);
    c = mix(c, a, on * smoothstep(.5, -.5, edge));
  }
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec3 c = vec3(0);
  {
    vec2 o = p - vec2(cx, hz);
    o = vec2(o.x * cos(roll) + o.y * sin(roll), o.y * cos(roll) - o.x * sin(roll));
    vec2 q = o / size.y;
    float down = max(.35, o.y), z = fall / down, line = smoothstep(-.8, .8, o.y);
    vec3 above = vec3(0);
    if (line < 1. || space > 0.) above = ridges(q, sky(q, true));
    c = above;
    if (line > 0.) {
      float s = odo + z, X = o.x * z / rw - side(z), foot = z / rw, deep = z * z / fall;
      float far = exp(-z * .045), haze = 1. - exp(-z * .024);
      float grain = fbm(vec2(X * 2.2, s * 1.4)), fine = noise(vec2(X * 14., s * 9.)) - .5;
      vec3 g = ground * (.62 + .8 * grain + .28 * fine * far);
      if (green > 0.) {
        float blades = noise(vec2(X * 34., s * 5.)) * noise(vec2(X * 9., s * 2.3));
        g = mix(g, mix(vec3(.1, .2, .06), vec3(.4, .46, .14), blades + .35 * grain) * (.55 + 1.3 * dot(low, vec3(.333))) , green * .62 * (1. - dry * .75));
      }
      if (dry > 0.) {
        g = mix(g, mix(ground, low, .35) * (.7 + .6 * grain), dry * .6);
        vec2 k = vec2(X, s) * 1.1; k += .35 * vec2(noise(k * 2.), noise(k * 2. + 9.)); vec2 e = abs(fract(k) - .5);
        g *= 1. - .5 * dry * smoothstep(.46, .5, max(e.x, e.y)) * far;
      }
      if (lava > 0.) {
        vec2 k = vec2(X * .5, s * .5) + .5 * vec2(noise(vec2(X, s) * .9), noise(vec2(X, s) * .9 + 5.));
        float v = abs(fbm(k * 1.3 + 2.) - .47), w = abs(noise(k * 2.6 + 11.) - .5);
        float glow = .008 / (v + .008) + .35 * .012 / (w + .012);
        g = mix(g, g * .55 + vec3(1.25, .36, .05) * glow * (.8 + .3 * sin(time * 1.3 + s)) + vec3(.3, .06, .01), lava * .9);
      }
      float sea = X < 0. ? seaL : seaR;
      if (sea > 0.) {
        float a = noise(vec2(X * .7 + time * .3, s * 2.2 - time * .9)) - .5, b = noise(vec2(X * 1.9 - time * .5, s * 5.5 + time * .7)) - .5;
        float wave = (a + .55 * b) * far;
        vec2 m = vec2(q.x + wave * .05, -q.y * .92 - .012 - abs(wave) * .11);
        vec3 w = mix(sky(m, ember > .5) * vec3(.7, .84, .92), ground * 1.1, .3 + .42 * (1. - haze) + .2 * wave);
        float path = exp(-pow((q.x - sunX) * (ember > .5 ? 11. : 7.), 2.));
        w += sunColour() * sun * path * smoothstep(.12, .42, a + .5 * b + .12) * (ember > .5 ? 1.7 : .75) * (.35 + .65 * exp(-z * .02));
        w += .5 * low * smoothstep(1.55, 1.12, abs(X) + .16 * sin(s * 1.7 + time) + .2 * a) * smoothstep(.0, .3, b + .2) * far; // foam on the bank
        g = mix(g, w, sea);
      }
      vec3 hazeC = mix(low, above, 0.) ;
      g = mix(g, hazeC * .92, haze * (lava > .5 ? .55 : .8));
      // in space there is nothing under the road
      vec3 below = above * (1. - .3 * smoothstep(0., .4, q.y));
      g = mix(g, below, space);
      // bank of gravel
      float a1 = abs(X), dry_ = smoothstep(stop, stop - .5, z + .25 * noise(vec2(X * 3., 1.))), bank = smoothstep(1.34 + foot, 1.26, a1 + .06 * noise(vec2(s * 3., X)));
      g = mix(g, mix(ground, vec3(.42, .36, .3) * (.35 + low * .7), .6) * (.7 + .6 * noise(vec2(X * 20., s * 14.))), bank * (1. - space) * .85 * road * dry_);
      // the road
      float on = smoothstep(1.06 + foot, 1.06 - foot, a1) * road * dry_;
      float asphalt = .5 + .22 * grain + .4 * (noise(vec2(X * 60., s * 40.)) - .5) * exp(-z * .35) + .2 * (noise(vec2(X * 24., s * 1.1)) - .5) * far;
      float tracks = .1 * (smoothstep(.17, .0, abs(a1 - .3)) + smoothstep(.17, .0, abs(a1 - .74)));
      vec3 lightC = .3 + .85 * mix(low, top, .3);
      vec3 r = vec3(.2, .198, .215) * (asphalt - tracks) * lightC * 1.55;
      vec2 mir = vec2(q.x + .01 * fine, -q.y * .95 - .01);
      float shine = mix(.1, .3, space) + .45 * smoothstep(8., 50., z);
      r = mix(r, sky(mir, space > .5), shine * mix(.55, 1., space));
      // paint
      float worn = .72 + .4 * noise(vec2(X * 30., s * 6.));
      float mark = smoothstep(foot, -foot, abs(a1 - .95) - .017);
      float dash = clamp((.5 - abs(fract(s / 2.6) - .5) - .31) / max(.012, deep / 2.6) + .5, 0., 1.);
      dash = mix(dash, .38, smoothstep(1., 3., deep / 1.3));
      mark = max(mark, smoothstep(foot, -foot, abs(X) - .02) * dash);
      r = mix(r, (vec3(.95, .93, .86) * (.35 + .75 * lightC)) * worn, mark * .92);
      r += space * vec3(.25, .4, 1.) * (.5 * exp(-abs(a1 - 1.03) * 26.) + .12 * exp(-abs(a1 - 1.) * 5.));
      // headlights
      float beam = lamp * exp(-z * .17) * (exp(-pow((X + .28) * 1.35, 2.)) + exp(-pow((X - .28) * 1.35, 2.))) * smoothstep(.9, 2.2, z);
      r += beam * (vec3(1., .9, .7) * (.1 + .3 * asphalt) + mark * .55);
      g += beam * .1 * vec3(1., .9, .7) * (1. - space);
      r = mix(r, hazeC, haze * .5 * (1. - space * .7));
      if (fly > 0.) { // the hole it leaves
        float inside = max(max(gap.x - z, z - gap.y) * .5, a1 - 1.);
        r = mix(r, vec3(.02, .012, .02), smoothstep(.03, -.03, inside) * smoothstep(0., .2, fly));
        r += vec3(1., .5, .18) * exp(-abs(inside) * 16.) * smoothstep(0., .2, fly) * .8;
      }
      c = mix(c, mix(g, r, on), line);
    }
    if (fog > 0.) {
      float n = fbm(q * 3. + vec2(time * .12, -time * .2) + 2. * fbm(q * 2. - time * .1));
      vec3 plasma = mix(low, top, n) * (.8 + .5 * n) + .22 * exp(-dot(q, q) * 5.);
      c = mix(c, plasma, fog);
    }
    c = mix(c, vec3(1., .97, .9), flash * (.55 + .45 * exp(-length(q - vec2(.1, -.05)) * 2.)));
    c *= 1. - .3 * pow(length((p / size - .5) * vec2(1., .8)) * 1.35, 3.) * (1. - fog);
  }
  if (mark > 0.) {
    c = min(c, 1.);
    float grey = dot(c, vec3(.3, .55, .15));
    c = mix(c, mix(vec3(grey), c, .55) * vec3(.2, .19, .27), .35 * mark + .6 * fly);
    c = board(p / unit, c);
  }
  c += (hash(gl_FragCoord.xy + fract(time)) - .5) / 170.;
  result = vec4(c, 1.);
}`;

export function createRoad(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL2');
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(place);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  const spots = {};
  const at = (name) => (spots[name] ??= gl.getUniformLocation(program, name));
  return {
    show(view, mood, more) {
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      const W = Math.round(view.w * d);
      const H = Math.round(view.h * d);
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      gl.viewport(0, 0, W, H);
      gl.uniform2f(at('size'), W, H);
      for (const key of ['hz', 'cx', 'rw', 'fall']) gl.uniform1f(at(key), view[key] * d);
      for (const key of ['time', 'odo', 'shift', 'roll', 'stop']) gl.uniform1f(at(key), more[key]);
      gl.uniform1f(at('unit'), d);
      for (const key of ['mark', 'fly', 'lens', 'life', 'mine']) gl.uniform1f(at(key), more[key]);
      if (more.mark > 0) {
        const { box, flat } = more;
        gl.uniformMatrix3fv(at('flat_'), true, flat.flat());
        gl.uniform4f(at('box'), box.x0, box.x1, box.y0, box.y1);
        gl.uniform3f(at('wall'), box.y2, box.y3, more.from);
        gl.uniform2f(at('gap'), ...more.gap);
      }
      gl.uniform1fv(at('bend'), more.bend);
      for (const key of ['top', 'low', 'ground']) gl.uniform3fv(at(key), mood[key]);
      for (const key of NUMBERS) gl.uniform1f(at(key), mood[key]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
    },
  };
}
