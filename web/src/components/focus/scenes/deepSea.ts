/** The deep sea: the view glides over the seabed, under moving light from the surface. */
export default `

float web(vec2 p, float t) {
  float a = noise(p + vec2(t * 0.35, 0.0) + 0.8 * noise(p * 1.7 - t * 0.3));
  float b = noise(p * 1.3 - vec2(0.0, t * 0.3) + 0.8 * noise(p * 1.9 + 5.0 + t * 0.25));
  float line = 1.0 - abs(a - b) * 2.6;
  return pow(clamp(line, 0.0, 1.0), 5.0);
}

/* The way of the camera, as a place beside the line it follows. */
float path(float z) {
  return 1.7 * sin(z * 0.145);
}

float seabed(vec2 p) {
  float dunes = noise(p * 0.23) * 1.5 + noise(p * 0.61 + 4.0) * 0.42;
  float rocky = noise(p * 0.37 + 11.0);
  float rocks = smoothstep(0.4, 0.85, rocky) * (1.7 + 1.5 * noise(p * 1.3)) + smoothstep(0.5, 0.66, rocky) * (0.42 * noise(p * 3.7) + 0.14 * noise(p * 9.0));
  /* Reefs stand on both sides and leave the way of the camera free. */
  return dunes + rocks * smoothstep(0.7, 3.2, abs(p.x - path(p.y))) - 0.75;
}

/* A fish from the side in its own units, swimming to the right: cover and shade. */
vec2 fish(vec2 q, float t) {
  float wave = 0.16 * sin(t * 9.0 - q.x * 3.2) * smoothstep(0.5, -1.4, q.x);
  q.y -= wave;
  float along = clamp((q.x + 1.0) * 0.5, 0.0, 1.0);
  float body = (0.05 + 1.02 * along * sqrt(1.0 - along)) - abs(q.y);
  body = min(body, min(q.x + 1.0, 0.97 - q.x));
  float tail = min(min(-0.75 - q.x, q.x + 1.5), (-0.62 - q.x) * 0.62 - abs(q.y));
  float notch = abs(q.y) * 0.9 - (q.x + 1.5) * 1.0 + 0.24;
  tail = min(tail, notch + 0.12);
  float fin = min(min(0.55 - 0.9 * (q.x - 0.15) * (q.x - 0.15) - q.y, q.y), min(q.x + 0.45, 0.4 - q.x));
  float inside = max(max(body, tail), fin * 0.8);
  return vec2(inside, 0.5 + 1.6 * smoothstep(0.12, -0.2, q.y));
}

vec3 jelly(vec2 q, float t, vec3 tint) {
  /* The bell opens slowly and closes quickly. */
  float beat = sin(t * 1.5 + 0.5 * sin(t * 1.5));
  q.x /= 1.0 + 0.13 * beat;
  q.y /= 1.0 - 0.1 * beat;
  float bell = length(q * vec2(1.0, q.y > 0.0 ? 1.15 : 2.6)) - 0.5;
  float rim = exp(-abs(bell) * 26.0);
  float inside = smoothstep(0.02, -0.25, bell);
  float ribs = 0.6 + 0.4 * cos(atan(q.x, q.y + 0.35) * 22.0);
  float glow = rim * 0.75 + inside * (0.2 + 0.2 * ribs) + 0.3 * exp(-dot(q, q) * 16.0);
  float down = -0.1 - q.y;
  if (down > 0.0 && down < 2.6) {
    for (int i = 0; i < 6; i++) {
      float n = float(i) - 2.5;
      float bend = n * 0.13 * (1.0 + 0.25 * down) + 0.13 * down * sin(down * 2.6 - t * 1.7 + n * 0.8);
      glow += 0.5 * exp(-abs(q.x - bend) * (55.0 - 9.0 * down)) * smoothstep(2.6, 0.2, down) * smoothstep(0.0, 0.15, down);
    }
  }
  return tint * (glow + 0.09 * exp(-dot(q, q) * 1.3));
}

vec3 scene(vec2 p) {
  float t = time;
  /* The camera glides forward, looks around and rolls a little with the swell. */
  vec3 eye = vec3(path(t * 0.62), 0.0, t * 0.62);
  float ahead = 1.4;
  eye.y = 1.55 + 0.28 * sin(t * 0.21) + 0.55 * (seabed(eye.xz + vec2(0.0, ahead)) + seabed(eye.xz + vec2(0.0, ahead * 2.6)));
  vec2 view = spin(0.055 * sin(t * 0.19)) * p;
  vec3 ray = normalize(vec3(view.x, view.y - 0.04 + 0.05 * sin(t * 0.13), 0.92));
  /* It looks where it goes. */
  ray.xz = spin(-0.2 * cos(t * 0.62 * 0.145) + 0.1 * sin(t * 0.053)) * ray.xz;

  vec3 deep = mix(vec3(0.0015, 0.013, 0.036), vec3(0.004, 0.055, 0.12), smoothstep(-0.35, 0.55, ray.y));
  float bright = 1.0 + 1.1 * swell;
  /* The surface, seen from below: a wide shimmer above the view. */
  float up = max(ray.y, 0.0);
  if (up > 0.02) {
    vec2 on = eye.xz * 0.3 + ray.xz / up * 1.9;
    float shimmer = web(on * 0.8, t * 1.5) + 0.5 * web(on * 1.9 + 3.0, t * 1.9);
    deep += vec3(0.09, 0.36, 0.42) * bright * pow(up, 1.7) * (1.1 + 3.0 * shimmer * smoothstep(0.02, 0.3, up));
  }

  vec3 light = deep;
  float far = 0.5;
  float hit = 0.0;
  for (int i = 0; i < 80; i++) {
    vec3 at = eye + ray * far;
    float gap = at.y - seabed(at.xz);
    if (gap < 0.003 * far) {
      hit = 1.0;
      break;
    }
    if (far > 24.0 || at.y > 6.5) {
      break;
    }
    far += max(gap * 0.6, 0.01 * far);
  }
  if (hit > 0.5) {
    vec3 at = eye + ray * far;
    vec2 e = vec2(0.012 + 0.003 * far, 0.0);
    float h = seabed(at.xz);
    vec3 face = normalize(vec3(h - seabed(at.xz + e.xy), e.x, h - seabed(at.xz + e.yx)));
    float rock = smoothstep(0.47, 0.56, noise(at.xz * 0.37 + 11.0)) * smoothstep(1.0, 2.0, abs(at.x - path(at.z)));
    /* Steep walls take their pattern from their height too, else it would smear. */
    vec2 skinAt = at.xz + at.y * vec2(0.83, 0.61);
    float ribs = sin((at.x * 0.4 + at.z + 0.5 * noise(at.xz * 1.3)) * 17.0);
    float grit = noise(skinAt * 26.0);
    vec3 sand = vec3(0.34, 0.33, 0.26) * (0.75 + 0.1 * ribs * smoothstep(9.0, 2.0, far) + 0.25 * grit);
    vec3 growth = mix(vec3(0.42, 0.1, 0.13), vec3(0.09, 0.28, 0.2), smoothstep(0.35, 0.65, noise(skinAt * 2.1 + 7.0)));
    growth = mix(growth, vec3(0.5, 0.3, 0.09), smoothstep(0.6, 0.75, noise(skinAt * 3.3)));
    vec3 stone = mix(vec3(0.07, 0.075, 0.08), growth, smoothstep(0.42, 0.7, noise(skinAt * 7.0) * 0.6 + face.y * 0.45));
    vec3 skin = mix(sand, stone * (0.55 + 0.9 * grit), rock);
    float nets = web(at.xz * 1.5, t * 1.3) + 0.55 * web(at.xz * 3.1 + 8.0, t * 1.7);
    float shine = (0.25 + 0.75 * max(face.y, 0.0)) * (0.32 + 1.5 * nets * max(face.y, 0.0)) * bright;
    vec3 lit = skin * vec3(0.55, 0.95, 1.0) * shine * 0.62 + skin * vec3(0.01, 0.05, 0.075);
    /* Water swallows the red first, then everything. */
    lit *= 1.9 * exp(-far * vec3(0.22, 0.07, 0.05));
    light = mix(deep, lit, exp(-far * 0.085));
  }

  /* Shafts of light from the surface, nearly upright, that wander. */
  float shafts = 0.0;
  float jitter = fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
  for (int i = 0; i < 16; i++) {
    float way = (float(i) + jitter) * 0.7 + 0.5;
    if (way > far) {
      break;
    }
    vec3 at = eye + ray * way;
    vec2 on = at.xz + vec2(0.42, 0.16) * at.y;
    float beam = noise(on * 0.95 + vec2(t * 0.16, -t * 0.1)) * noise(on * 2.1 - vec2(t * 0.13, 0.0));
    shafts += 0.56 * smoothstep(0.18, 0.62, beam) * exp(-way * 0.13) * smoothstep(-0.5, 3.6, at.y);
  }
  light += vec3(0.035, 0.19, 0.27) * shafts * 0.34 * bright;

  /* Shoals that turn together; the nearest fish pass in front. */
  for (int k = 0; k < 2; k++) {
    float g = float(k);
    float way = k == 0 ? 1.0 : -1.0;
    float pass = fract(t * (0.021 + 0.006 * g) + 0.3 + 0.45 * g);
    vec2 middle = vec2(way * (pass * 3.6 - 1.8), 0.17 - 0.34 * g + 0.1 * sin(t * 0.33 + g * 2.0));
    vec2 rel = p - middle;
    if (dot(rel, rel) < 0.34) {
      for (int i = 0; i < 13; i++) {
        float n = float(i) + g * 20.0;
        vec2 spot = vec2(hash1(n + 1.0) - 0.5, (hash1(n + 41.0) - 0.5) * 0.5) * vec2(0.72, 0.62);
        spot += 0.022 * vec2(sin(t * 0.9 + n), cos(t * 1.2 + n * 1.7));
        float size = (0.021 + 0.015 * hash1(n + 77.0)) * (1.0 + 0.35 * g);
        vec2 q = (rel - spot) * vec2(way, 1.0) / size;
        q = spin(-0.16 * cos(t * 0.33 + g * 2.0)) * q;
        if (abs(q.x) < 1.7 && abs(q.y) < 1.1) {
          vec2 seen = fish(q * vec2(1.0, 1.0 + 0.25 * g), t * (0.8 + 0.3 * hash1(n)) + n);
          float soft = pixel / size;
          vec3 scales = mix(vec3(0.02, 0.085, 0.11), vec3(0.16, 0.42, 0.45), clamp(q.y * 1.7 + 0.42, 0.0, 1.0)) * bright;
          scales += vec3(0.35, 0.6, 0.55) * 0.35 * pow(max(sin(t * 1.3 + n * 2.0 + q.x), 0.0), 8.0) * step(0.0, q.y);
          /* One shoal is silver, the other golden with a dark band. */
          vec3 gold = vec3(0.62, 0.36, 0.05) * (0.35 + 0.9 * smoothstep(-0.4, 0.35, q.y)) * (1.0 - 0.8 * smoothstep(0.12, 0.04, abs(q.x - 0.3)));
          scales = mix(scales, gold * bright, g * 0.85);
          scales *= 1.0 - smoothstep(0.1, 0.05, length(q - vec2(0.68, 0.1)));
          light = mix(light, scales, smoothstep(-soft, soft, seen.x) * (0.72 + 0.2 * g));
        }
      }
    }
  }

  /* Jellyfish that rise slowly and glow. */
  float side = 0.5 * aspect * max(1.0, 0.95 / aspect);
  for (int i = 0; i < 3; i++) {
    float n = float(i);
    float rise = fract(t * (0.011 + 0.003 * n) + 0.42 + 0.31 * n);
    vec2 at = vec2((i == 0 ? -0.8 : i == 1 ? 0.84 : 0.05) * side + 0.06 * sin(t * 0.21 + n * 3.0), rise * 2.4 - 1.2);
    float size = i == 0 ? 0.17 : i == 1 ? 0.12 : 0.075;
    vec3 tint = i == 0 ? vec3(0.75, 0.25, 0.62) : i == 1 ? vec3(0.2, 0.55, 0.85) : vec3(0.55, 0.4, 0.85);
    vec2 q = spin(0.18 * sin(t * 0.3 + n * 2.0)) * (p - at) / size;
    if (abs(q.x) < 2.6 && q.y < 1.8 && q.y > -3.0) {
      light += jelly(q, t + n * 1.7, tint) * (0.42 + 0.3 * swell) * (i == 2 ? 0.6 : 1.0);
    }
  }

  /* A visitor: a large ray that beats its fins as it passes. */
  if (visitor.x > 0.0) {
    float way = visitor.y < 0.5 ? 1.0 : -1.0;
    vec2 q = p - vec2(way * (visitor.x * 2.0 - 1.0) * (side + 0.5), 0.1 + 0.2 * sin(visitor.y * 30.0) + 0.08 * sin(visitor.x * 6.0));
    q = vec2(q.x * way, q.y) / 0.23;
    float beat = sin(t * 2.3 - abs(q.x) * 0.8);
    float lift = q.y - 0.55 * beat * smoothstep(0.0, 1.0, abs(q.y)) * abs(q.y);
    float body = min(0.62 - abs(q.x + 0.55 * abs(lift)) - 0.3 * abs(lift), 1.0 - abs(lift));
    float tail = min(0.025 - abs(q.y - 0.05 * sin(q.x * 4.0 + t * 2.0)), min(q.x + 1.9, -0.3 - q.x));
    float soft = pixel / 0.23;
    float cover = smoothstep(-soft, soft * 2.0, max(body, tail));
    light = mix(light, vec3(0.006, 0.035, 0.05) + vec3(0.03, 0.12, 0.14) * smoothstep(0.35, 0.0, body) * bright, cover * 0.94);
  }

  /* Fine flakes that drift towards the eye. */
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    float age = fract(t * 0.07 + n * 0.25);
    vec2 q = p / mix(1.0, 0.18, age) * 1.5 + vec2(n * 13.0 + 0.04 * t, 0.05 * t);
    vec2 cell = floor(q * 4.5);
    vec2 at = 0.2 + 0.6 * vec2(hash(cell + n), hash(cell + n + 9.0));
    float dot_ = smoothstep(0.045, 0.0, length(fract(q * 4.5) - at)) * step(0.6, hash(cell + 3.0 + n));
    light += vec3(0.2, 0.42, 0.45) * dot_ * sin(3.1416 * age) * 0.5;
  }
  return light * vec3(0.8, 0.86, 1.0);
}`;
