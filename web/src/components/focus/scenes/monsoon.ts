import { BIRDS } from "./shared";

/** A rainforest in the monsoon: trees in the mist, rain near and far, and birds that pass. */
export default `${BIRDS}
/* Leaves as a mass: 0 outside, up to 1, with a ragged edge that sways. */
float foliage(vec2 q, float edge, float t) {
  vec2 wind = vec2(sin(t * 0.7 + q.y * 2.0 + q.x) * 0.03, sin(t * 1.1 + q.x * 3.0) * 0.02);
  q += wind;
  float mass = edge + (fbm(q * 2.3) - 0.5) * 0.75 + (noise(q * 13.0) - 0.5) * 0.17 + (noise(q * 29.0) - 0.5) * 0.09;
  return mass;
}

/* A long leaf that hangs over: from its foot along a bent rib, with a slit edge. */
vec2 frond(vec2 p, vec2 foot, float lean, float size, float t, float seed) {
  float sway = 0.05 * sin(t * 0.8 + seed) + 0.025 * sin(t * 1.9 + seed * 2.0);
  vec2 q = spin(-(lean + sway)) * (p - foot) / size;
  q.y += 0.42 * q.x * q.x + 0.03 * sin(t * 1.3 + seed) * q.x;
  if (q.x < 0.0 || q.x > 0.985) {
    return vec2(0.0);
  }
  float half_ = 0.2 * pow(max(sin(3.1416 * pow(min(q.x, 1.0), 0.72)), 0.0), 0.8);
  float slit = abs(fract(q.x * 17.0 - abs(q.y) * 5.0) - 0.5);
  half_ *= 0.72 + 0.56 * smoothstep(0.02, 0.24, slit);
  float soft = pixel / size * 1.4;
  float cover = smoothstep(-soft, soft, half_ - abs(q.y));
  float rib = smoothstep(0.011 + soft, 0.004, abs(q.y));
  float vein = 0.75 + 0.35 * smoothstep(0.05, 0.4, slit) + 0.25 * step(0.0, q.y);
  return vec2(cover, vein + rib * 0.9);
}

/* Rain in one depth: thin streaks that fall in lanes, each at its own moment. */
float rain(vec2 p, float lanes, float speed, float length_, float t, float seed) {
  p = spin(0.07) * p;
  float x = p.x * lanes;
  float lane = floor(x);
  float own = hash(vec2(lane, seed));
  float y = p.y * length_ + t * speed * (0.85 + 0.3 * own) + own * 37.0;
  float drop = floor(y);
  float pick = hash(vec2(lane, drop + seed * 3.0));
  float place = 0.25 + 0.5 * hash(vec2(drop, lane + seed));
  float thin = smoothstep(0.13 + pixel * lanes, 0.0, abs(fract(x) - place));
  float along = fract(y);
  return step(0.42, pick) * thin * smoothstep(0.0, 0.06, along) * smoothstep(0.62, 0.1, along);
}

Bird macaw(float seed, float t) {
  Bird b;
  float kind = hash1(seed * 13.0);
  bool red = kind < 0.6;
  b.body = red ? vec3(0.75, 0.035, 0.02) : vec3(0.9, 0.5, 0.03);
  b.inner = red ? vec3(0.8, 0.09, 0.03) : vec3(0.04, 0.28, 0.75);
  b.outer = red ? vec3(0.04, 0.14, 0.62) : vec3(0.03, 0.12, 0.55);
  b.head = red ? vec3(0.8, 0.06, 0.03) : vec3(0.06, 0.4, 0.62);
  b.rear = red ? vec3(0.7, 0.05, 0.05) : vec3(0.04, 0.22, 0.7);
  b.tail = 0.85;
  b.lift = vec2(0.1 + 0.7 * sin(t * 8.5 + seed), 0.7 * sin(t * 8.5 + seed - 0.9));
  b.bank = 0.12 * sin(t * 0.7 + seed);
  return b;
}

vec3 withBird(vec3 light, vec3 ray, float way, float across, float high, float deep, float size, float seed, float t, vec3 mist, float dim) {
  Bird b = macaw(seed, t);
  b.ahead = normalize(vec3(way, 0.1 * cos(across * 3.0 + seed), 0.3 * sin(seed)));
  b.at = vec3(way * across, high + 0.16 * sin(across * 1.6 + seed) + 0.035 * sin(t * 8.5 + seed + 2.0), deep);
  b.size = size;
  vec4 seen = birdSeen(ray, b);
  return mix(light, mix(seen.rgb * 0.75, mist, dim), seen.a);
}

vec3 scene(vec2 p) {
  float t = time;
  vec3 ray = normalize(vec3(p, 1.0));
  float far = swell * (0.75 + 0.25 * noise(vec2(t * 2.5, 1.0)));
  /* Daylight that comes through a gap in the canopy, breathing with the clouds. */
  float open = exp(-2.6 * dot(p - vec2(0.12, 0.26), (p - vec2(0.12, 0.26)) * vec2(0.6, 1.0)));
  vec3 mist = vec3(0.05, 0.115, 0.095) + vec3(0.36, 0.52, 0.4) * open * (0.85 + 0.15 * sin(t * 0.35));
  mist += vec3(0.4, 0.5, 0.62) * far * (0.3 + open);
  vec3 light = mist * (0.78 + 0.45 * fbm(p * 2.2 + vec2(t * 0.05, 0.0)));
  vec2 drift = vec2(0.09 * sin(t * 0.11), 0.02 * sin(t * 0.17));

  float floor_ = -0.31;
  for (int i = 0; i < 5; i++) {
    float n = float(i);
    float near = (n + 1.0) / 5.0;
    /* Layers from far to near, each larger; they slide past each other as the view drifts. */
    float zoom = mix(3.4, 0.95, sqrt(near));
    vec2 q = (p + drift * near * 1.3) * zoom + vec2(n * 17.3, 0.0);
    float dim = pow(near, 1.05);
    vec3 dark = mix(vec3(0.03, 0.07, 0.045), vec3(0.006, 0.016, 0.01), near);
    float wide = 0.62;
    float cell = floor(q.x / wide);
    float pick = hash(vec2(cell, n + 3.0));
    float sag = 0.05 * sin(q.y * 1.3 + pick * 9.0) + 0.012 * sin(q.y * 5.0 + pick * 20.0);
    float beside = q.x - (cell + 0.32 + 0.36 * hash(vec2(cell, n))) * wide - sag;
    float root = (p.y - floor_) * zoom;
    float thick = 0.03 + 0.05 * pick * pick + 0.075 * exp(-max(root, 0.0) * 4.2);
    float soft = pixel * zoom * 1.3;
    float trunk = smoothstep(-soft, soft, thick - abs(beside)) * step(0.28, pick);
    /* Bark, moss on one side, and wet light on the edge that faces the gap. */
    float across = beside / thick;
    float bark = 0.62 + 0.6 * noise(vec2(across * 5.0 + pick * 40.0, q.y * 5.0)) * noise(vec2(across * 11.0, q.y * 19.0));
    float glint = smoothstep(0.35, 1.0, across * sign(0.12 - p.x)) * (0.45 + 0.55 * noise(q * vec2(9.0, 26.0) - vec2(0.0, t * 1.6)));
    vec3 wood = dark * bark * 2.1 + vec3(0.012, 0.04, 0.008) * noise(q * 11.0) + mist * glint * 0.32;
    light = mix(light, mix(mist * 0.75, wood, dim), trunk);
    /* A vine beside some of the trees. */
    float hang = q.x - (cell + 0.5) * wide - 0.035 * sin(q.y * 1.7 + pick * 30.0) - 0.02 * (0.5 - p.y) * sin(t * 0.5 + pick * 9.0);
    float vine = smoothstep(0.007 + soft, 0.003, abs(hang)) * step(0.6, hash(vec2(cell, n + 9.0)));
    light = mix(light, mix(mist * 0.7, dark * 1.6, dim), vine * step(floor_ + 0.12 + 0.35 * hash(vec2(cell, n + 5.0)), p.y));
    /* The crown above and the shrubs below. */
    float crown = foliage(q, (p.y - 0.31 - 0.05 * n * 0.4) * 2.4, t);
    float shrub = foliage(q + 31.0, (floor_ + 0.02 + 0.04 * (4.0 - n) - p.y) * 3.2, t * 0.8);
    float leaves = max(crown, shrub);
    float cover = smoothstep(0.0, 0.05, leaves);
    float shade = 0.5 + 1.1 * noise(q * 13.0 + 3.0) * noise(q * 27.0);
    vec3 green = mix(vec3(0.035, 0.115, 0.03), vec3(0.075, 0.17, 0.035), noise(q * 3.0 + 9.0)) * shade;
    green *= mix(1.0, 0.42, near);
    green += mist * 0.35 * smoothstep(0.14, 0.0, leaves) * open;
    light = mix(light, mix(mist * 0.72, green, dim), cover);
    /* Mist and rain between this layer and the next. */
    float fog = fbm(vec2(p.x * 1.6 + t * (0.035 + 0.01 * n), p.y * 3.0) + n * 5.0);
    light = mix(light, mist, (0.36 - 0.3 * near) * smoothstep(0.3, 0.8, fog) * smoothstep(0.35, -0.25, p.y));
    light += mist * rain(p + drift * near, 95.0 - 13.0 * n, 3.4 + 0.75 * n, 3.2 - 0.32 * n, t, n + 1.0) * (0.1 + 0.055 * n);
    /* Birds pass between the trees. */
    if (i == 1 || i == 2 || i == 3) {
      float way = i == 2 ? -1.0 : 1.0;
      float across = fract(t * (0.028 + 0.006 * n) + n * 0.37) * 9.0 - 4.5;
      float seed = n * 4.0 + floor(t * (0.028 + 0.006 * n) + n * 0.37);
      float deep = 6.2 - n;
      light = withBird(light, ray, way, across, 0.5 - 0.42 * (n - 1.0) + 0.2 * sin(seed), deep, 0.3, seed, t, mist, 0.45 - 0.12 * n);
      light = withBird(light, ray, way, across - 0.75, 0.75 - 0.42 * (n - 1.0) + 0.2 * sin(seed), deep, 0.27, seed + 0.7, t, mist, 0.45 - 0.12 * n);
    }
  }

  /* The flooded ground: it mirrors the daylight, broken by rings where drops fall. */
  float down = floor_ - 0.03 - p.y + 0.012 * noise(vec2(p.x * 9.0, 2.0));
  if (down > 0.0) {
    vec2 on = vec2(p.x / (down + 0.09), 1.0 / (down + 0.09));
    float rings = 0.0;
    for (int i = 0; i < 3; i++) {
      float n = float(i);
      vec2 cell = on * (1.5 + 0.6 * n) + n * 7.7;
      vec2 id = floor(cell);
      float own = hash(id + n);
      float age = fract(t * 1.1 + own);
      float born = floor(t * 1.1 + own);
      vec2 at = 0.3 + 0.4 * vec2(hash(id + born), hash(id + born + 5.0));
      float ring = length(fract(cell) - at) - age * 0.3;
      rings += sin(clamp(ring * 42.0, -4.7, 4.7)) * exp(-ring * ring * 160.0) * (1.0 - age) * step(0.25, own);
    }
    float mirror = 0.3 + 0.6 * noise(vec2(on.x * 1.3 + 0.12 * rings, on.y * 0.25 + 4.0)) + 0.32 * rings;
    float bank = smoothstep(0.36, 0.58, fbm(on * vec2(0.5, 0.8) + 2.0));
    vec3 pool = mist * (0.12 + 0.55 * mirror * exp(-abs(p.x - 0.1) * 1.4));
    vec3 mud = vec3(0.018, 0.028, 0.015) * (0.6 + noise(on * 5.0));
    light = mix(light, mix(mud, pool, bank), smoothstep(0.0, 0.02, down));
  }

  /* A visitor: a bird that flies past close by. */
  if (visitor.x > 0.0) {
    float way = visitor.y < 0.5 ? 1.0 : -1.0;
    light = withBird(light, ray, way, (visitor.x * 2.0 - 1.0) * 3.2, 0.45 * sin(visitor.y * 40.0), 2.7, 0.4, floor(visitor.y * 90.0), t, mist, 0.0);
  }

  /* Leaves close to the eye, at the edges. */
  float side = 0.5 * aspect * max(1.0, 0.95 / aspect);
  for (int i = 0; i < 7; i++) {
    float n = float(i);
    float s = mod(n, 2.0) < 0.5 ? -1.0 : 1.0;
    vec2 q = vec2(p.x * -s, p.y);
    float foot = i < 4 ? 0.36 + 0.1 * floor(n / 2.0) : -0.62;
    float lean = i < 4 ? 0.1 - 0.35 * floor(n / 2.0) : 0.95 + 0.3 * (n - 5.0);
    vec2 leaf = frond(q, vec2(-side - 0.05, foot), lean, 0.52 + 0.1 * hash1(n + 2.0), t, n * 2.1);
    vec3 green = mix(vec3(0.012, 0.045, 0.014), vec3(0.03, 0.085, 0.02), hash1(n)) * leaf.y + mist * 0.03 * leaf.y;
    light = mix(light, green, leaf.x);
  }
  light += mist * rain(p, 20.0, 6.6, 1.3, t, 21.0) * 0.17;
  return light * 0.92;
}`;
