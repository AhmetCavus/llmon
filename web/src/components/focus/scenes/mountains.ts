import { BIRDS } from "./shared";

/** Huge peaks over a sea of clouds, a rising sun, and eagles and hawks on the wind. */
export default `${BIRDS}
const float TOP = 4.75;
const vec3 VALLEY = vec3(209.2, 2.3, 64.4);

/* The height of the ridges: sharp where the noise folds over. */
float ground(vec2 p, int fine) {
  float sum = 0.0;
  float size = 1.0;
  float last = 1.0;
  p *= 0.21;
  for (int i = 0; i < 8; i++) {
    if (i >= fine) {
      break;
    }
    float ridge = 1.0 - abs(2.0 * noise(p) - 1.0);
    ridge *= ridge;
    sum += ridge * size * last;
    last = clamp(ridge * 1.35, 0.0, 1.0);
    p = TURN * p * 2.07 + 3.7;
    size *= 0.47;
  }
  return sum * 2.65;
}

vec3 heaven(vec3 ray, vec3 sun, float t) {
  float high = max(ray.y, 0.0);
  float near = max(dot(ray, sun), 0.0);
  vec3 sky = mix(vec3(0.42, 0.19, 0.12), vec3(0.018, 0.05, 0.15), pow(smoothstep(-0.05, 0.62, high), 0.6));
  sky += vec3(0.75, 0.3, 0.09) * pow(near, 7.0) * 0.55;
  /* The sun: its disc, a glow that breathes, and rays that turn slowly. */
  vec2 around = vec2(ray.x - sun.x, ray.y - sun.y);
  vec2 turn = around / max(length(around), 0.001);
  float rays = noise(turn * 3.1 + vec2(20.0 + t * 0.09, t * 0.13)) * noise(turn * 6.7 + vec2(40.0 - t * 0.11, t * 0.07));
  float breath = 1.0 + 0.12 * sin(t * 0.9) + 0.9 * swell;
  sky += vec3(1.0, 0.55, 0.22) * pow(near, 90.0) * 1.1 * breath;
  sky += vec3(1.0, 0.6, 0.28) * rays * pow(near, 16.0) * 1.15 * breath;
  sky += vec3(1.0, 0.8, 0.5) * (smoothstep(0.9986, 0.9993, near) * 3.4 + 0.5 * pow(near, 900.0));
  /* Long clouds, lit from below where the sun is near. */
  vec2 q = ray.xz / (high + 0.13);
  float veil = fbm(q * vec2(0.7, 1.5) + vec2(t * 0.045, 0.0));
  veil = smoothstep(0.5, 0.86, veil) * smoothstep(0.0, 0.12, high);
  vec3 lit = mix(vec3(0.2, 0.17, 0.24), vec3(1.25, 0.62, 0.32), pow(near, 3.0));
  return mix(sky, lit, veil * 0.75);
}

Bird eagle(float turn, float t, float seed) {
  Bird b;
  b.body = vec3(0.028, 0.017, 0.011);
  b.inner = vec3(0.05, 0.03, 0.018);
  b.outer = vec3(0.02, 0.013, 0.01);
  b.head = vec3(0.75, 0.68, 0.6);
  b.rear = vec3(0.7, 0.62, 0.54);
  b.tail = 0.42;
  b.lift = wingbeat(t, 5.2, 0.42, seed);
  b.ahead = vec3(-sin(turn), 0.0, cos(turn));
  return b;
}

Bird hawk(float turn, float t, float seed) {
  Bird b = eagle(turn, t, seed);
  b.lift = wingbeat(t, 7.6, 0.5, seed);
  b.body = vec3(0.09, 0.05, 0.03);
  b.inner = vec3(0.13, 0.07, 0.04);
  b.outer = vec3(0.045, 0.028, 0.02);
  b.head = vec3(0.07, 0.04, 0.025);
  b.rear = vec3(0.24, 0.075, 0.03);
  return b;
}

vec3 scene(vec2 p) {
  float t = time;
  vec3 ray = normalize(vec3(p.x, p.y + 0.1, 1.05));
  /* The sun climbs and sinks again within some minutes. */
  float climb = 0.5 - 0.5 * cos(t * 0.021 + 0.9);
  vec3 sun = normalize(vec3(-0.27 + 0.2 * climb, 0.2 + 0.17 * climb, 1.0));
  /* The view drifts in a slow loop above a valley, clear of every peak, so it can run for hours. */
  vec3 eye = VALLEY + vec3(1.7 * sin(t * 0.041), 0.12 * sin(t * 0.07), 0.7 - 1.3 * cos(t * 0.031));

  float far = 1.2;
  float hit = 0.0;
  float last = 1.2;
  float lastGap = 0.0;
  for (int i = 0; i < 110; i++) {
    vec3 at = eye + ray * far;
    float gap = at.y - ground(at.xz, 4);
    if (gap < 0.0006 * far) {
      /* Between the last two steps, where the line between them meets the ground. */
      far = mix(last, far, clamp(lastGap / max(lastGap - gap, 0.0001), 0.0, 1.0));
      hit = 1.0;
      break;
    }
    if (far > 46.0 || (ray.y > 0.0 && at.y > TOP)) {
      break;
    }
    last = far;
    lastGap = gap;
    far += max(gap * 0.36, 0.0045 * far);
  }

  vec3 light = heaven(ray, sun, t);
  vec3 haze = mix(vec3(0.17, 0.15, 0.24), vec3(0.95, 0.45, 0.2), pow(max(dot(ray, sun), 0.0), 5.0));
  haze *= 1.0 + 0.45 * swell;
  if (hit > 0.5) {
    vec3 at = eye + ray * far;
    vec2 e = vec2(0.004 + 0.0016 * far, 0.0);
    int fine = far < 14.0 ? 8 : 6;
    float h = ground(at.xz, fine);
    vec3 face = normalize(vec3(h - ground(at.xz + e.xy, fine), e.x, h - ground(at.xz + e.yx, fine)));
    float snow = smoothstep(0.4, 0.62, face.y + 0.14 * (at.y - 2.3) + 0.16 * noise(at.xz * 9.0) - 0.05);
    vec3 rock = mix(vec3(0.055, 0.045, 0.045), vec3(0.12, 0.095, 0.085), noise(at.xz * 14.0 + at.y * 9.0));
    vec3 skin = mix(rock, vec3(0.62, 0.66, 0.76), snow);
    /* Does the light reach it, past the ridges on the way to the sun? */
    float open = 1.0;
    float way = 0.12;
    for (int i = 0; i < 9; i++) {
      vec3 on = at + sun * way;
      open = min(open, 9.0 * (on.y - ground(on.xz, 3)) / way);
      way *= 1.55;
    }
    open = clamp(open, 0.0, 1.0);
    float warm = max(dot(face, sun), 0.0) * open;
    float edge = pow(1.0 - max(dot(face, -ray), 0.0), 3.0);
    vec3 shine = vec3(2.6, 1.35, 0.68) * warm * (1.0 + 0.8 * swell);
    shine += vec3(0.16, 0.2, 0.36) * (0.55 + 0.45 * face.y);
    shine += vec3(0.8, 0.4, 0.2) * edge * 0.22 * open;
    light = mix(skin * shine, haze * 0.62, 1.0 - exp(-0.0021 * far * far));
  }
  /* The sea of clouds in the valleys: the ray meets its surface, which rolls slowly. */
  float level = 1.42;
  if (ray.y < 0.0) {
    float reach = (level - eye.y) / ray.y;
    vec2 on = (eye + ray * reach).xz;
    float roll = fbm(on * 0.55 + vec2(t * 0.055, -t * 0.03));
    float ripple = fbm(on * 1.7 - vec2(t * 0.08, 0.0) + roll * 2.0);
    float depth = max(far - reach + (roll - 0.5) * 3.2 + (ripple - 0.5) * 1.1, 0.0);
    float cover = (1.0 - exp(-depth * 1.15)) * smoothstep(0.8, 3.0, reach);
    vec3 white = mix(vec3(0.17, 0.18, 0.3), vec3(0.95, 0.52, 0.32), pow(max(dot(normalize(ray.xz), normalize(sun.xz)), 0.0), 14.0) * 0.72 + 0.12);
    white *= 0.45 + 1.0 * roll * (0.5 + ripple);
    light = mix(light, mix(white, haze * 0.75, 1.0 - exp(-0.0011 * reach * reach)), cover);
  }

  /* The birds, from the farthest to the nearest. */
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    float seed = n * 7.3 + 2.0;
    Bird b;
    float reach;
    if (i < 4) {
      float way = i == 1 || i == 3 ? -1.0 : 1.0;
      float turn = way * t * (0.16 + 0.02 * n) + n * 1.9;
      b = hawk(way > 0.0 ? turn : turn + 3.1416, t, seed);
      vec3 centre = vec3(i == 0 ? -3.6 : i == 1 ? 3.7 : i == 2 ? 1.0 : -0.9, i == 2 ? 2.35 : 1.25 + 0.35 * n, 9.0 - n);
      b.at = centre + vec3(cos(turn) * 1.9, 0.3 * sin(t * 0.23 + seed), sin(turn) * 1.5);
      b.bank = way * -0.62;
      b.size = 0.36;
      reach = 9.0;
    } else {
      float way = i == 4 ? -1.0 : 1.0;
      float turn = way * t * 0.13 + (i == 4 ? 0.7 : 3.6);
      b = eagle(way > 0.0 ? turn : turn + 3.1416, t, seed);
      vec3 centre = i == 4 ? vec3(1.3, 0.35, 6.2) : vec3(-0.9, -0.75, 5.4);
      b.at = centre + vec3(cos(turn) * 2.5, 0.35 * sin(t * 0.19 + seed), sin(turn) * 1.7);
      b.bank = way * -0.55;
      b.size = 0.68;
      reach = 5.0;
    }
    vec4 seen = birdSeen(ray, b);
    vec3 rim = vec3(0.12, 0.055, 0.02) * (0.5 + swell);
    light = mix(light, mix(seen.rgb * 0.8 + rim * 0.12, haze, reach * 0.012), seen.a);
  }
  /* A visitor: a hawk that glides past close by. */
  if (visitor.x > 0.0) {
    float way = visitor.y < 0.5 ? 1.0 : -1.0;
    Bird b = hawk(0.0, t, 5.0);
    b.ahead = normalize(vec3(way, 0.07, 0.22));
    b.at = vec3(way * (visitor.x * 2.0 - 1.0) * 4.6, 0.85 * sin(visitor.y * 40.0) + visitor.x * 0.5, 4.0 + visitor.x);
    b.bank = way * 0.35;
    b.size = 0.62;
    vec4 seen = birdSeen(ray, b);
    light = mix(light, seen.rgb + 0.004, seen.a);
  }
  return light;
}`;
