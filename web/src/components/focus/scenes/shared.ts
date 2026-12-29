/**
 * What the scenes of Focus have in common. A scene is GLSL that defines `vec3 scene(vec2 p)`:
 * the linear light at `p`, which is 0 in the middle, 1 high and as wide as the screen. On a
 * narrow screen it covers more height, so the scene never loses its middle.
 */
export const VERTEX = `
attribute vec2 corner;
varying vec2 uv;
void main() {
  uv = corner * 0.5 + 0.5;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

const HEAD = `
precision highp float;
varying vec2 uv;
uniform float time;
uniform float aspect;
/* The size of one pixel in the units of p. */
uniform float pixel;
/* 0 to 1 to 0 while a swell of light passes. */
uniform float swell;
/* A visitor: how far it has come, 0 to 1, or 0 for none; and a random number of its own. */
uniform vec2 visitor;

float hash1(float n) {
  n = fract(n * 0.1031);
  n *= n + 33.33;
  return fract(n * (n + n));
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
    mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);

/* Clouds, mist and smoke: 0 to 1, around 0.5. */
float fbm(vec2 p) {
  float sum = 0.0;
  float size = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += size * noise(p);
    p = TURN * p * 2.03 + 7.1;
    size *= 0.5;
  }
  return sum / 0.9375;
}

mat2 spin(float angle) {
  float c = cos(angle);
  float s = sin(angle);
  return mat2(c, s, -s, c);
}
`;

const TAIL = `
void main() {
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * max(1.0, 0.95 / aspect);
  vec3 rgb = 1.0 - exp(-max(scene(p), 0.0));
  rgb = mix(12.92 * rgb, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
  /* A touch of grain hides the steps between 8-bit shades. */
  gl_FragColor = vec4(rgb + (hash(gl_FragCoord.xy + 0.5) - 0.5) / 200.0, 1.0);
}`;

export const fragment = (scene: string): string => HEAD + scene + TAIL;

/**
 * A bird in space, seen from the origin. Each wing is two flat panels, hinged at the body and
 * at the wrist; the view ray hits them and the outline is drawn there, so it turns, banks and
 * beats its wings in true perspective. Returns its colour, and how much it covers.
 */
export const BIRDS = `
struct Bird {
  vec3 at;
  vec3 ahead;
  float bank;
  /* The angle of the wings above level, at the body and at the wrist. */
  vec2 lift;
  /* Half the span of its wings. */
  float size;
  /* The length of the tail. */
  float tail;
  vec3 body;
  vec3 inner;
  vec3 outer;
  vec3 head;
  vec3 rear;
};

/* How far a spot lies inside a panel's outline; x runs along the wing, y ahead. */
float wingInside(vec2 q, float part) {
  float x = (q.x + part) * 0.5;
  float lead = 0.1 + 0.11 * sin(min(x * 3.1, 2.6)) - 0.05 * x * x * x;
  float trail = -0.13 - 0.05 * sin(x * 5.0) + 0.03 * x;
  /* The flight feathers spread like fingers at the tip. */
  float slots = 0.02 * cos(q.y * 112.0) + (0.985 - x - 0.9 * abs(q.y - 0.03) * abs(q.y - 0.03) * 4.0) * 0.12;
  return min(min(lead - q.y, q.y - trail), slots);
}

vec4 birdSeen(vec3 ray, Bird b) {
  float near = dot(b.at, ray);
  vec3 miss = b.at - ray * near;
  if (near < 0.0 || dot(miss, miss) > b.size * b.size * 1.7) {
    return vec4(0.0);
  }
  float soft = pixel * near / b.size * 0.9;
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), b.ahead));
  vec3 up = cross(b.ahead, side);
  vec3 right = side * cos(b.bank) + up * sin(b.bank);
  up = cross(b.ahead, right);
  vec4 seen = vec4(0.0);
  /* The tail, a fan in the plane of the body. */
  float along = dot(b.at, up) / dot(ray, up);
  vec3 spot = (ray * along - b.at) / b.size;
  vec2 q = vec2(dot(spot, right), dot(spot, b.ahead));
  float fan = min(0.035 + (-0.12 - q.y) * 0.32 * min(1.0, 0.4 / b.tail) - abs(q.x), min(q.y + b.tail, 0.05 - q.y));
  float cover = smoothstep(-soft, soft, fan);
  seen = vec4(b.rear, cover);
  for (int i = 0; i < 2; i++) {
    float s = i == 0 ? 1.0 : -1.0;
    vec3 arm = right * s * cos(b.lift.x) + up * sin(b.lift.x);
    vec3 hand = right * s * cos(b.lift.y) + up * sin(b.lift.y);
    vec3 face = cross(arm, b.ahead);
    spot = (ray * dot(b.at, face) / dot(ray, face) - b.at) / b.size;
    q = vec2(dot(spot, arm) * 2.0, dot(spot, b.ahead));
    float inside = min(min(wingInside(q, 0.0), q.x * 0.5 + 0.02), (1.0 - q.x) * 0.5 + soft);
    cover = smoothstep(-soft, soft, inside);
    vec3 paint = b.inner * (0.72 + 0.5 * smoothstep(-0.15, 0.2, q.y)) * (0.93 + 0.07 * sin(q.x * 40.0));
    seen = mix(seen, vec4(paint, 1.0), cover);
    vec3 wrist = b.at + arm * b.size * 0.5;
    face = cross(hand, b.ahead);
    spot = (ray * dot(wrist, face) / dot(ray, face) - wrist) / b.size;
    q = vec2(dot(spot, hand) * 2.0, dot(spot, b.ahead));
    inside = min(wingInside(q, 1.0), q.x * 0.5 + soft);
    cover = smoothstep(-soft, soft, inside);
    paint = b.outer * (0.7 + 0.5 * smoothstep(-0.15, 0.2, q.y)) * (0.9 + 0.1 * sin(q.x * 40.0));
    seen = mix(seen, vec4(paint, 1.0), cover);
  }
  /* The body and the head: the closest approach of the ray to the line from tail to beak. */
  vec3 w = -b.at;
  float bend = dot(ray, b.ahead);
  float place = clamp(dot(w - ray * dot(w, ray), b.ahead) / max(1.0 - bend * bend, 0.001), -0.3 * b.size, 0.4 * b.size);
  vec3 line = b.at + b.ahead * place;
  float off = length(line - ray * dot(line, ray)) / b.size;
  float l = place / b.size;
  float girth = l > 0.2 ? 0.066 - 1.4 * (l - 0.27) * (l - 0.27) - step(0.33, l) * (l - 0.33) * 0.5 : 0.085 - 0.55 * (l - 0.05) * (l - 0.05);
  cover = smoothstep(-soft, soft, girth - off);
  vec3 skin = l > 0.345 ? vec3(0.55, 0.36, 0.05) : l > 0.2 ? b.head : b.body;
  return mix(seen, vec4(skin * (0.75 + 0.5 * (1.0 - off / max(girth, 0.01))), 1.0), cover);
}

/* The lift of wings that mostly glide and now and then beat, "often" from 0 to 1. */
vec2 wingbeat(float t, float speed, float often, float seed) {
  float beating = smoothstep(1.0 - often - 0.12, 1.0 - often + 0.12, noise(vec2(t * 0.35, seed)));
  float beat = sin(t * speed + seed);
  float late = sin(t * speed + seed - 0.9);
  return mix(vec2(0.13, 0.05), vec2(0.12 + 0.55 * beat, 0.05 + 0.8 * late), beating);
}
`;
