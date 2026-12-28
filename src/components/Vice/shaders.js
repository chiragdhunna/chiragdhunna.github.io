// The world behind the page. Everything is worked out in CSS pixels from the
// point where the road meets the horizon.
export const quadVertex = `
attribute vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const worldFragment = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uView;
uniform float uDpr;
uniform vec2 uHorizon;
uniform float uDrop;
uniform float uMetre;
uniform float uTravel;
uniform float uTime;
uniform float uNight;
uniform float uDaySun;
uniform float uCurve; // how far the road bends sideways at the horizon
uniform float uPan;
uniform float uBoost;
uniform float uWanted;
uniform float uDim;
uniform vec3 uPage;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float clouds(vec2 p) {
  return noise(p) * 0.5 + noise(p * 2.1 + 7.3) * 0.28 + noise(p * 4.3 + 1.7) * 0.15
    + noise(p * 8.9) * 0.07;
}

vec3 ramp(float h, vec3 a, vec3 b, vec3 c, vec3 d) {
  vec3 color = mix(a, b, smoothstep(0.0, 0.2, h));
  color = mix(color, c, smoothstep(0.15, 0.5, h));
  return mix(color, d, smoothstep(0.42, 1.0, h));
}

// q.y is the height above the horizon, in screen heights.
vec3 air(vec2 q) {
  float h = clamp(q.y / 0.62, 0.0, 1.0);
  vec3 day = ramp(h, vec3(1.0, 0.84, 0.6), vec3(1.0, 0.62, 0.52), vec3(0.94, 0.55, 0.7), vec3(0.45, 0.62, 0.88));
  vec3 night = ramp(h, vec3(1.0, 0.5, 0.26), vec3(0.93, 0.22, 0.47), vec3(0.4, 0.11, 0.5), vec3(0.055, 0.03, 0.17));
  return mix(day, night, uNight);
}

vec3 sky(vec2 q) {
  vec3 color = air(q);
  vec2 sun = vec2(0.0, mix(uDaySun, 0.062, uNight));
  float d = length(q - sun);
  vec3 sunColor = mix(vec3(1.0, 0.95, 0.76), vec3(1.0, 0.78, 0.4), uNight);
  color += sunColor * (0.42 * exp(-d * 5.0) + 0.35 * exp(-d * 16.0));
  color = mix(color, sunColor * 1.05, smoothstep(0.108, 0.102, d));

  // Clouds sit on a flat ceiling, so they flatten towards the horizon.
  vec2 ceiling = vec2(q.x, 0.55) / (q.y + 0.13);
  float cover = smoothstep(0.5, 0.82, clouds(ceiling * vec2(0.75, 1.5) + vec2(uTime * 0.012, 0.0)));
  cover *= smoothstep(0.015, 0.14, q.y);
  vec3 lit = mix(vec3(1.0, 0.86, 0.8), vec3(1.0, 0.36, 0.46), uNight);
  vec3 shade = mix(vec3(0.86, 0.52, 0.68), vec3(0.3, 0.08, 0.38), uNight);
  color = mix(color, mix(shade, lit, exp(-d * 2.6)), cover * 0.72);

  vec2 cell = floor(q * 120.0);
  float star = step(0.988, hash(cell)) * smoothstep(0.2, 0.05, length(fract(q * 120.0) - 0.5)) * smoothstep(0.24, 0.55, q.y) * (1.0 - cover);
  color += star * uNight * (0.45 + 0.4 * sin(uTime * 2.0 + cell.x));
  return color;
}

vec3 city(vec2 q, vec3 back) {
  vec3 color = back;
  for (int i = 0; i < 2; i++) {
    float layer = float(i);
    float width = mix(0.03, 0.046, layer);
    float column = q.x / width + layer * 11.5;
    float id = floor(column);
    float across = fract(column);
    float pick = hash(vec2(id, 3.0 + layer));
    float centre = (id + 0.5 - layer * 11.5) * width;
    float height = (0.03 + mix(0.24, 0.14, layer) * pick * pick) * (0.35 + exp(-abs(centre) * 1.5));
    // Leave a gap where the sun meets the road.
    height *= 0.12 + 0.88 * smoothstep(0.08, 0.22, abs(centre));
    float inset = 0.05 + 0.14 * hash(vec2(id, 9.0));
    float body = step(q.y, height) * step(inset, across) * step(across, 1.0 - inset);
    body = max(body, step(q.y, height + 0.028) * step(abs(across - 0.5), 0.025) * step(0.55, pick));
    vec3 wall = mix(vec3(0.76, 0.5, 0.62), vec3(0.17, 0.055, 0.26), uNight);
    wall = mix(wall, back, mix(0.5, 0.16, layer));
    vec2 grid = vec2(across * 9.0, q.y * 230.0);
    float window = step(0.3, fract(grid.x)) * step(0.4, fract(grid.y));
    float on = step(0.6, hash(floor(grid) + id * 17.0));
    vec3 lamp = mix(vec3(1.0, 0.76, 0.42), vec3(0.3, 0.95, 0.92), step(0.8, hash(vec2(id, 5.0))));
    wall += lamp * window * on * uNight * 0.6;
    float sign = step(0.68, hash(vec2(id, 21.0))) * smoothstep(0.006, 0.0, abs(q.y - height + 0.007));
    wall += mix(vec3(1.0, 0.15, 0.55), vec3(0.1, 0.9, 1.0), step(0.5, across)) * sign * uNight;
    color = mix(color, wall, body);
  }
  return color;
}

vec3 above(vec2 q) {
  return city(q, sky(q));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / uDpr, uView.y - gl_FragCoord.y / uDpr);
  vec2 q = vec2(p.x - uHorizon.x, uHorizon.y - p.y) / uView.y;
  // Turning swings the sky and the city the other way.
  vec2 view = vec2(q.x + uPan, q.y);
  vec3 color;

  if (q.y > 0.0) {
    color = above(view);
  } else {
    float near = max(0.002, (p.y - uHorizon.y) / uDrop);
    float ahead = 7.0 / near;
    float away = 1.0 - min(near, 1.0);
    float x = (p.x - uHorizon.x - uCurve * away * away) / (uMetre * near);
    float side = abs(x);
    float z = ahead + uTravel;
    float fine = 0.7 / (uMetre * near);

    // Sea: the sky and the city, broken up by waves.
    float wave = noise(vec2(x * 0.5, z * 0.35 + uTime * 0.7)) - 0.5;
    wave += 0.5 * (noise(vec2(x * 1.6 + uTime * 0.4, z * 1.1)) - 0.5);
    vec2 mirror = vec2(view.x + wave * 0.05, -q.y * 0.85 + abs(wave) * 0.05);
    vec3 deep = mix(vec3(0.2, 0.62, 0.7), vec3(0.09, 0.05, 0.24), uNight);
    color = mix(above(mirror), deep, mix(0.45, 0.32, uNight) + 0.2 * min(near, 1.0));
    color += vec3(1.0, 0.7, 0.45) * smoothstep(0.3, 0.55, wave) * exp(-abs(view.x) * 3.5) * 0.55;

    // Beach, kerb and road.
    vec3 sand = mix(vec3(0.98, 0.83, 0.68), vec3(0.42, 0.18, 0.38), uNight);
    sand *= 0.9 + 0.2 * noise(vec2(x * 3.0, z * 3.0));
    float shore = 10.5 + 1.2 * noise(vec2(z * 0.12, x > 0.0 ? 3.0 : 8.0));
    color = mix(color, vec3(1.0, 0.9, 0.88), smoothstep(0.8, 0.0, abs(side - shore)) * 0.35);
    color = mix(color, sand, smoothstep(shore + 0.1 + fine, shore, side));
    vec3 kerb = mix(vec3(0.95, 0.86, 0.84), vec3(0.4, 0.22, 0.46), uNight);
    kerb *= 0.86 + 0.14 * step(0.5, fract(z * 0.25));
    color = mix(color, kerb, smoothstep(6.3 + fine, 6.3, side));

    vec3 road = mix(vec3(0.42, 0.34, 0.43), vec3(0.085, 0.05, 0.13), uNight);
    road *= 0.92 + 0.16 * noise(vec2(x * 9.0, z * 5.0)) * min(1.0, near * 2.0);
    // A wet road picks up the sky.
    float puddle = 0.35 + 0.65 * noise(vec2(x * 0.7, z * 0.16));
    road += air(vec2(q.x, -q.y * 0.7)) * puddle * mix(0.1, 0.26, uNight);
    float glare = exp(-pow((view.x + wave * 0.05) / (0.07 - q.y * 0.1), 2.0)) * exp(q.y * 5.0);
    road += vec3(1.0, 0.6, 0.35) * glare * puddle * mix(0.25, 0.6, uNight);
    float edge = smoothstep(0.09 + fine, 0.09, abs(side - 4.95));
    float dash = smoothstep(0.08 + fine, 0.08, abs(side - 1.75)) * step(fract(z / 7.0), 0.45);
    float paint = max(edge, dash) * 0.14 / (0.14 + fine);
    road = mix(road, mix(vec3(1.0, 0.97, 0.92), vec3(1.0, 0.8, 0.72), uNight), paint * 0.85);
    float beam = exp(-x * x * 0.35) * smoothstep(7.0, 11.0, ahead) * exp(-ahead * 0.05);
    road += vec3(1.0, 0.82, 0.6) * beam * 0.35 * uNight;
    color = mix(color, road, smoothstep(5.3 + fine, 5.3, side));

    vec3 haze = mix(vec3(1.0, 0.84, 0.66), vec3(0.98, 0.42, 0.36), uNight);
    color = mix(color, haze, 0.75 * exp(-near * 20.0));
  }

  // Nitro: light streaks rushing out from the horizon.
  float angle = atan(q.y, q.x);
  float reach = length(q);
  // One ray per slice of the circle, each with its own length and timing.
  float slice = (angle / 6.28318 + 0.5) * 150.0;
  float ray = floor(slice);
  float seed = hash(vec2(ray, 4.0));
  float run = fract(seed * 7.0 + uTime * (1.1 + seed) - reach * 0.9);
  float streak = step(0.62, hash(vec2(ray, 11.0))) * smoothstep(0.5, 0.1, abs(fract(slice) - 0.5));
  streak *= smoothstep(0.0, 0.12, run) * smoothstep(0.55, 0.15, run);
  color += vec3(1.0, 0.6, 0.8) * streak * smoothstep(0.15, 0.8, reach) * uBoost * 0.6;

  color = mix(color, uPage, uDim);

  // Wanted: red and blue wash in from the sides, slowly enough to be safe.
  float pulse = 0.5 + 0.5 * sin(uTime * 4.0);
  color += vec3(1.0, 0.06, 0.16) * exp(-p.x / uView.x * 5.0) * pulse * uWanted * 0.26;
  color += vec3(0.1, 0.25, 1.0) * exp(-(1.0 - p.x / uView.x) * 5.0) * (1.0 - pulse) * uWanted * 0.42;

  color += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 160.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

export const spriteVertex = `
attribute vec2 aCorner;
uniform vec2 uView;
uniform vec4 uRect; // centre x, bottom y, width, height
uniform float uLean;
varying vec2 vUv;
void main() {
  vec2 corner = vec2(aCorner.x - 0.5, aCorner.y);
  vec2 p = vec2(uRect.x + corner.x * uRect.z, uRect.y - corner.y * uRect.w);
  p.x += uLean * corner.y * uRect.w;
  p.y += uLean * corner.x * uRect.z * 0.35;
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
  vUv = vec2(aCorner.x, 1.0 - aCorner.y);
}
`;

export const spriteFragment = `
precision mediump float;
uniform sampler2D uTexture;
uniform vec3 uTint;
uniform vec4 uBlend; // colour to blend towards, and how much
uniform float uAlpha;
uniform float uGlow;
varying vec2 vUv;
void main() {
  vec4 texel = texture2D(uTexture, vUv);
  vec3 color = mix(texel.rgb * uTint, uBlend.rgb * texel.a, uBlend.a);
  gl_FragColor = vec4(color, texel.a * (1.0 - uGlow)) * uAlpha;
}
`;
