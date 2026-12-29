/** A fire on a clearing at night; it lights the trees around it and sends up sparks. */
export default `
const vec2 HEARTH = vec2(0.0, -0.335);

/* The tiers of its branches; they differ left and right and hang down unevenly. */
float tiers(vec2 q, float tall, float seed) {
  float y = q.y / tall;
  float hang = 1.5 * abs(q.x) / tall + 0.7 * noise(vec2(q.x * 26.0, seed + floor(y * 6.0)));
  return y * 12.0 + hang + step(0.0, q.x) * 0.45 + 0.8 * noise(vec2(y * 5.0, seed + step(0.0, q.x) * 7.0));
}

/* A spruce as a dark shape: how far a spot lies inside; y runs from the foot to the tip. */
float spruce(vec2 q, float tall, float seed) {
  float y = q.y / tall;
  if (y < 0.0 || y > 1.0) {
    return -1.0;
  }
  float tier = fract(tiers(q, tall, seed));
  float wide = (1.02 - y) * (0.13 + 0.1 * (1.0 - tier)) * tall;
  wide += (noise(vec2(q.x * 95.0, q.y * 130.0) + seed) - 0.5) * 0.045 * tall * (1.05 - y);
  return wide - abs(q.x);
}

float star(vec2 p, float t) {
  vec2 cell = floor(p);
  float pick = hash(cell);
  vec2 at = 0.25 + 0.5 * vec2(hash(cell + 17.0), hash(cell + 31.0));
  return step(0.93, pick) * smoothstep(0.05 + 0.07 * hash(cell + 47.0), 0.0, length(fract(p) - at)) * (0.7 + 0.3 * sin(t * (0.5 + pick) + pick * 400.0));
}

/* A log from one end to the other: how far inside, along and across. */
vec3 log_(vec2 p, vec2 a, vec2 b, float thick) {
  vec2 way = b - a;
  float along = clamp(dot(p - a, way) / dot(way, way), 0.0, 1.0);
  vec2 off = p - a - way * along;
  float across = dot(off, normalize(vec2(-way.y, way.x)));
  return vec3(thick - length(off), along, across / thick);
}

/* How hot the fire is at a spot; q is 0 at its foot and 1 at the height of its tongues. */
float flame(vec2 q, float t, float seed, float wide) {
  float rise = max(q.y, 0.0);
  float curl = fbm(vec2(q.x * 2.4 + seed, q.y * 1.7 - t * 1.75)) - 0.5;
  float lick = noise(vec2(q.x * 7.0 + seed * 3.0, q.y * 4.2 - t * 3.6)) - 0.5;
  float x = q.x + curl * (0.18 + 0.85 * rise) + lick * 0.2 * rise;
  float shape = wide * (1.0 - 0.72 * smoothstep(0.0, 1.0, rise)) * (0.55 + 0.45 * smoothstep(-0.1, 0.14, q.y));
  float heat = 1.0 - abs(x) / shape - 1.5 * smoothstep(0.03, -0.1, q.y);
  return heat - 0.95 * rise * rise + 0.75 * (curl + 0.45 * lick) * (0.35 + rise);
}

vec3 scene(vec2 p) {
  float t = time;
  /* The flicker: a few unrelated rhythms; one value lights the whole clearing. */
  float flicker = 0.82 + 0.2 * noise(vec2(t * 2.1, 1.0)) + 0.14 * (noise(vec2(t * 6.3, 5.0)) - 0.5) + 0.75 * swell;
  vec3 warm = vec3(1.0, 0.36, 0.085);
  float ground = -0.215;

  /* The night sky with the band of the Milky Way. */
  vec3 light = mix(vec3(0.007, 0.011, 0.024), vec3(0.002, 0.003, 0.009), smoothstep(-0.2, 0.5, p.y));
  float band = exp(-pow(dot(p - vec2(0.1, 0.25), vec2(0.45, 0.89)) * 4.2, 2.0));
  light += vec3(0.022, 0.024, 0.042) * band * fbm(p * 5.0 + 3.0) * 1.3;
  light += vec3(0.6, 0.66, 0.85) * (star(p * 34.0, t) + 0.6 * star(p * 61.0 + 7.0, t) * (0.6 + band));

  /* The forest in rows, each nearer to the fire and brighter lit. */
  for (int i = 0; i < 4; i++) {
    float n = float(i);
    float cellWide = 0.13 + 0.055 * n;
    float shift = n * 3.7 + 0.004 * n * sin(t * 0.4);
    for (int j = 0; j < 2; j++) {
      float cell = floor((p.x + shift) / cellWide) + float(j) - step(fract((p.x + shift) / cellWide), 0.5);
      float own = hash(vec2(cell, n * 7.0 + 1.0));
      float middle = (cell + 0.5 + 0.36 * (own - 0.5)) * cellWide - shift;
      /* The clearing opens around the fire. */
      float tall = (0.34 + 0.085 * n + 0.2 * own) * (0.62 + 0.6 * smoothstep(0.05, 0.75, abs(middle)));
      float sway = 0.006 * sin(t * 0.6 + own * 20.0) * (p.y - ground);
      vec2 q = vec2(p.x - middle - sway, p.y - ground - 0.012 + 0.018 * n);
      float inside = spruce(q, tall, own * 50.0);
      float cover = smoothstep(-pixel, pixel, inside);
      if (cover > 0.0) {
        vec2 away = vec2(p.x - HEARTH.x, (p.y - HEARTH.y) * 0.85);
        float reach = exp(-dot(away, away) * (6.5 - 0.7 * n)) * (0.12 + 0.12 * n);
        /* Needles hang from the branches, which are bright where they stick out of the dark. */
        float slope = q.y + 0.55 * abs(q.x);
        float branch = fract(tiers(q, tall, own * 50.0));
        float needles = noise(vec2(q.x * 260.0, slope * 70.0)) * noise(vec2(q.x * 45.0, slope * 150.0) + own * 30.0);
        needles = 0.04 + 2.6 * needles * smoothstep(0.85, 0.1, branch) * smoothstep(0.25, 0.75, noise(q * 34.0 + own * 9.0));
        float facing = 0.35 + 0.65 * smoothstep(-0.05, 0.05, -(q.x) * sign(middle - HEARTH.x));
        vec3 green = vec3(0.0025, 0.005, 0.006) + warm * vec3(0.62, 1.0, 0.9) * reach * needles * facing * flicker;
        light = mix(light, green, cover);
      }
    }
  }

  /* The ground: earth and grass, lit in a circle that flickers. */
  float down = ground - p.y + 0.012 * (noise(vec2(p.x * 7.0, 3.0)) - 0.5);
  if (down > 0.0) {
    float deep = 1.0 / (down + 0.13);
    vec2 on = vec2(p.x * deep, deep);
    float hearth = 1.0 / (ground - HEARTH.y + 0.13);
    vec2 away = vec2(on.x - HEARTH.x * hearth, (on.y - hearth) * 0.62);
    float reach = 1.0 / (1.0 + 1.25 * dot(away, away));
    float earth = 0.3 + 0.8 * fbm(on * 3.4) * (0.55 + 0.9 * noise(on * 23.0));
    float dance = 0.8 + 0.4 * noise(vec2(atan(away.y, away.x) * 2.2, t * 1.7));
    vec3 soil = vec3(0.0022, 0.003, 0.0042) + warm * vec3(1.0, 0.85, 0.8) * earth * reach * dance * flicker * 0.42;
    light = mix(light, soil, smoothstep(0.0, 0.012, down));
    /* Blades of grass at the lower edge. */
    float blade = 0.1 * pow(noise(vec2(p.x * 260.0 + 5.0 * sin(t * 0.9 + p.x * 7.0) * (p.y + 0.5), 1.0)), 1.5) * (0.35 + noise(vec2(p.x * 9.0, 9.0)));
    light = mix(light, light * 0.12, smoothstep(0.0, 0.012, blade - (p.y + 0.5)));
  }

  /* Smoke that leaves above the flames, lit from below. */
  vec2 up = p - HEARTH;
  if (up.y > 0.1) {
    float lean = 0.11 * sin(up.y * 2.4 - t * 0.3) * up.y;
    float plume = exp(-pow((up.x - lean) / (0.06 + 0.24 * up.y), 2.0));
    float smoke = smoothstep(0.42, 0.8, fbm(vec2(up.x * 4.5, up.y * 3.0 - t * 0.42))) * plume;
    light = mix(light, light * 0.8 + warm * 0.09 * flicker * exp(-up.y * 2.6) + 0.006, smoke * smoothstep(0.1, 0.32, up.y) * 0.75);
  }
  /* The air glows around the fire. */
  float away = length(up * vec2(1.0, 0.8) - vec2(0.0, 0.08));
  light += warm * flicker * (0.13 * exp(-away * 5.2) + 0.014 * exp(-away * 2.2));

  /* Stones around the hearth, the far ones behind the fire. */
  for (int i = 0; i < 11; i++) {
    float n = float(i);
    float turn = n * 0.5712 + 0.1;
    vec2 at = HEARTH + vec2(cos(turn) * 0.165, sin(turn) * 0.043 - 0.012);
    float size = 0.021 + 0.011 * hash1(n + 5.0) - sin(turn) * 0.005;
    vec2 q = (p - at) / size * vec2(0.8, 1.15);
    float inside = 1.0 - length(q) + 0.16 * (noise(q * 2.2 + n * 9.0) - 0.5);
    float cover = smoothstep(-pixel / size, pixel / size, inside);
    vec2 to = normalize(HEARTH + vec2(0.0, 0.05) - at);
    float lit = max(dot(normalize(q + 1e-3), to), 0.0) * 0.85 + 0.1;
    vec3 stone = vec3(0.004) + warm * vec3(0.8, 0.95, 1.1) * lit * flicker * (0.32 + 0.4 * noise(q * 5.0 + n));
    light = mix(light, stone * 0.75, cover);
  }

  /* The wood: logs that lean together, black outside and glowing in the cracks. */
  float base = HEARTH.y - 0.012;
  for (int i = 0; i < 5; i++) {
    vec2 a = i == 0 ? vec2(-0.125, 0.0) : i == 1 ? vec2(0.13, -0.002) : i == 2 ? vec2(-0.085, -0.022) : i == 3 ? vec2(0.075, -0.026) : vec2(-0.02, -0.03);
    vec2 b = i == 0 ? vec2(0.035, 0.075) : i == 1 ? vec2(-0.03, 0.082) : i == 2 ? vec2(0.05, 0.035) : i == 3 ? vec2(-0.055, 0.03) : vec2(0.012, 0.09);
    vec3 seen = log_(p, vec2(HEARTH.x, base) + a, vec2(HEARTH.x, base) + b, i < 2 ? 0.0165 : 0.0145);
    float cover = smoothstep(-pixel, pixel, seen.x);
    float bark = noise(vec2(seen.y * 26.0 + float(i) * 9.0, seen.z * 2.6));
    float cracks = smoothstep(0.56, 0.82, noise(vec2(seen.y * 34.0 + float(i) * 5.0, seen.z * 3.4 + 0.12 * t)));
    float hot = smoothstep(0.1, 0.75, seen.y);
    vec3 wood = warm * (0.05 + 0.15 * bark * (1.0 - hot)) * flicker + vec3(1.0, 0.2, 0.025) * cracks * hot * (1.3 + 0.5 * sin(t * 1.9 + seen.y * 14.0));
    light = mix(light, wood, cover);
  }
  float embers = exp(-pow(up.x / 0.085, 2.0) - pow((up.y + 0.012) / 0.02, 2.0));
  light += vec3(1.3, 0.27, 0.035) * embers * (0.45 + 0.8 * noise(up * 60.0 + vec2(0.0, t * 0.6))) * flicker;

  /* The flames: a wide body and two quicker tongues. */
  float high = 0.29 * (1.0 + 0.1 * noise(vec2(t * 1.4, 8.0)) + 0.5 * swell);
  vec2 q = (up + vec2(0.0, 0.004)) / high;
  if (abs(q.x) < 1.1 && q.y > -0.2 && q.y < 1.7) {
    float heat = flame(q, t, 0.0, 0.36);
    heat = max(heat, flame((q - vec2(-0.13, 0.0)) * vec2(1.0, 1.35), t * 1.12, 5.0, 0.2) - 0.04);
    heat = max(heat, flame((q - vec2(0.14, 0.0)) * vec2(1.0, 1.55), t * 1.2, 11.0, 0.19) - 0.04);
    heat = max(heat, 0.0);
    vec3 fire = vec3(2.9, 0.62, 0.07) * smoothstep(0.0, 0.42, heat);
    fire += vec3(2.2, 1.7, 0.32) * smoothstep(0.22, 0.85, heat);
    fire += vec3(0.7, 1.3, 1.1) * smoothstep(0.7, 1.25, heat);
    float cover = smoothstep(0.0, 0.3, heat);
    light = light * (1.0 - 0.75 * cover) + fire * (0.8 + 0.2 * flicker);
  }

  /* Sparks that rise, swing and go out; a visitor is a whole burst of them. */
  for (int i = 0; i < 26; i++) {
    float n = float(i);
    float own = hash1(n * 3.0 + 7.0);
    float cycle = t * (0.16 + 0.17 * own) + own * 9.0;
    float age = fract(cycle);
    float life = hash1(floor(cycle) + n * 17.0);
    if (i >= 14) {
      age = visitor.x;
      life = hash1(n + floor(visitor.y * 500.0));
      if (age <= 0.0) {
        break;
      }
      age = clamp(age * (0.75 + 0.5 * own), 0.0, 1.0);
    }
    float reach = 0.3 + 0.55 * life;
    vec2 at = HEARTH + vec2((life - 0.5) * (0.1 + 0.42 * age) + 0.035 * sin(age * 9.0 + n * 2.0) * age, 0.08 + age * reach);
    vec2 off = p - at;
    float glow = exp(-dot(off, off) * 190000.0) + 0.09 * exp(-dot(off, off) * 7000.0);
    light += vec3(3.4, 1.15, 0.2) * glow * (1.0 - age) * smoothstep(0.0, 0.08, age);
  }
  return light;
}`;
