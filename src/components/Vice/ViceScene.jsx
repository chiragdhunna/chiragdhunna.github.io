import React, { useEffect, useRef } from "react";
import {
  quadVertex,
  spriteFragment,
  spriteVertex,
  worldFragment,
} from "./shaders";
import {
  FLAP_FRAMES,
  PEOPLE_NAMES,
  WALK_FRAMES,
  drawBeam,
  drawBoat,
  drawCar,
  drawCones,
  drawFlyingFlamingo,
  drawGator,
  drawGlow,
  drawHelicopter,
  drawLamp,
  drawPalm,
  drawPerson,
  drawPickup,
  drawPlane,
  drawPolice,
  drawSaloon,
  drawSign,
  drawTruck,
} from "./sprites";
import { ROUTE } from "./route";
import { SKILLS, tick } from "../Game/runRules";
import { THEME_EVENT, getTheme } from "../../utils/theme";
import "./ViceScene.css";

export const NITRO_EVENT = "vice:nitro";
// detail: { run, paused, onFrame } while the driving game is on, or null.
export const RUN_EVENT = "vice:run";
// detail: "fireworks", "wanted", "flock" or "gator"
export const EFFECT_EVENT = "vice:effect";

const PAGE_COLORS = { dark: [0.051, 0.027, 0.094], light: [1, 0.945, 0.902] };
const CAMERA_HEIGHT = 2.2; // metres
const SPACING = 11; // metres between things beside the road
const ROWS = 15;
const WHITE = [1, 1, 1];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
const mixColor = (a, b, t) => a.map((value, i) => mix(value, b[i], t));
const chance = (n) => {
  const value = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
};

// Every picture in the scene. Each is drawn the first time it is needed.
const ART = {
  palm: drawPalm,
  lamp: drawLamp,
  glow: drawGlow,
  helicopter: drawHelicopter,
  beam: drawBeam,
  boat: drawBoat,
  cones: drawCones,
  gator0: () => drawGator(0),
  gator1: () => drawGator(1),
};
PEOPLE_NAMES.forEach((name) => {
  for (let i = 0; i < WALK_FRAMES; i += 1) ART[name + i] = () => drawPerson(name, i);
});
for (let i = 0; i < FLAP_FRAMES; i += 1) ART[`flamingo${i}`] = () => drawFlyingFlamingo(i);

// Everything with words on it. Drawn again once the web fonts arrive.
const LETTERED = {
  car: () => drawCar("CHIRAG"),
  police: drawPolice,
  plane: () => drawPlane("HIRE CHIRAG TODAY"),
  legacy: () => drawTruck(["LEGACY", "CODE"], "#22a7b8"),
  scope: () => drawTruck(["SCOPE", "CREEP"], "#d9541e"),
  debt: () => drawTruck(["TECH", "DEBT"], "#7c4dff"),
  saloon: () => drawSaloon({ roof: "#ffd23f", body: ["#ffe9a0", "#e0a416", "#5b3a06"], text: "TAXI" }),
  nitro: () => drawPickup("Nitro", "#ff7db7"),
};
ROUTE.forEach((stop) => {
  LETTERED[stop.id] = () => drawSign(stop);
});
SKILLS.forEach((skill) => {
  LETTERED[skill] = () => drawPickup(skill, "#7ff0e4");
});

// Width and height in metres of what is on the road in the driving game.
const SIZES = {
  legacy: [2.7, 2.9],
  scope: [2.7, 2.9],
  debt: [2.7, 2.9],
  saloon: [2.4, 1.15],
  gator: [3.1, 1.5],
  cones: [2.7, 1.3],
  skill: [2.7, 1.35],
  nitro: [2.3, 1.15],
};

const STROLLERS = [
  { name: "tourist", pace: 1.1, side: 1 },
  { name: "runner", pace: 3.2, side: -1 },
  { name: "owner", pace: 0.9, side: 1 },
  { name: "skater", pace: 4.2, side: -1 },
  { name: "runner", pace: -3, side: 1 },
  { name: "tourist", pace: -1, side: -1 },
];
const SPARKS = { skill: [0.5, 1, 0.95], nitro: [1, 0.5, 0.75], smash: [1, 0.75, 0.4], crash: [1, 0.35, 0.2] };
const FIREWORKS = [[1, 0.36, 0.64], [1, 0.72, 0.36], [0.5, 0.95, 0.9], [0.75, 0.55, 1]];

function createProgram(gl, vertex, fragment) {
  const program = gl.createProgram();
  [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  });
  gl.bindAttribLocation(program, 0, "aCorner");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || "Shader link failed");
  }
  const uniforms = {};
  const active = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < active; i += 1) {
    const { name } = gl.getActiveUniform(program, i);
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  return { program, uniforms };
}

function createTexture(gl, source) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

/**
 * A sunset drive into the city, fixed behind the page. Scrolling drives the
 * car. It fades back behind each section and comes forward again on every
 * [data-drive] gap, where the road bends and a sign passes overhead. At
 * #contact the police join in.
 * The theme sets the time of day. Without WebGL the CSS sunset shows instead.
 * While the driving game is on, the same road becomes the game.
 */
function ViceScene() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) {
      canvas.classList.add("is-static");
      document.documentElement.dataset.scene = "none"; // hides the game's buttons
      return undefined;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let world;
    let sprite;
    let buffer;
    let textures = {};
    let frame = 0;
    let previous = 0;
    let time = 0;
    let travel = 0;
    let quality = 1;
    let slow = 0;
    let skipped = false;
    let night = getTheme() === "light" ? 0 : 1;
    let dim = document.getElementById("hero") ? 0 : 0.86;
    let wanted = 0;
    let boost = 0;
    let boosting = 0;
    let steer = 0;
    let speed = 0;
    let lastScroll = window.scrollY;
    let rush = 0;
    let curve = 0;
    let drift = 0;
    let pointer = 0;
    let game = null;
    let playing = 0; // 0 is the page's camera, 1 the game's
    let sparks = [];
    const effects = { fireworks: 0, wanted: 0, flock: 0, gator: 0 };

    const bindArt = (name) => {
      if (textures[name]) gl.bindTexture(gl.TEXTURE_2D, textures[name]);
      else textures[name] = createTexture(gl, (ART[name] || LETTERED[name])());
    };

    const setup = () => {
      world = createProgram(gl, quadVertex, worldFragment);
      sprite = createProgram(gl, spriteVertex, spriteFragment);
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      textures = {};
      ["palm", "lamp", "glow", "car"].forEach(bindArt);
    };

    const drawSprite = (name, rect, options = {}) => {
      const { tint = WHITE, blend = [0, 0, 0, 0], alpha = 1, glow = 0, lean = 0 } = options;
      bindArt(name);
      gl.uniform4fv(sprite.uniforms.uRect, rect);
      gl.uniform3fv(sprite.uniforms.uTint, tint);
      gl.uniform4fv(sprite.uniforms.uBlend, blend);
      gl.uniform1f(sprite.uniforms.uAlpha, alpha);
      gl.uniform1f(sprite.uniforms.uGlow, glow);
      gl.uniform1f(sprite.uniforms.uLean, lean);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const draw = (now) => {
      frame = 0;
      const run = game?.run;
      const still = motionQuery.matches && !run;

      // Behind the reading sections half the frames are enough.
      if (!still && !run && dim > 0.8 && !skipped) {
        skipped = true;
        request();
        return;
      }
      skipped = false;

      const elapsed = previous ? (now - previous) / 1000 : 0;
      const step = Math.min(elapsed, 0.05);
      previous = now;

      if (!still && dim < 0.5 && elapsed > 0.026 && elapsed < 0.5) slow += 1;
      else slow = Math.max(0, slow - 1);
      if (slow > 30 && quality > 0.45) {
        quality *= 0.8;
        slow = 0;
      }

      const view = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
      const width = Math.round(view.width * dpr);
      const height = Math.round(view.height * dpr);
      if (!width || !height) {
        request();
        return;
      }
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      const hero = document.getElementById("hero")?.getBoundingClientRect();
      const contact = document.getElementById("contact")?.getBoundingClientRect();
      const past = hero ? clamp(-hero.top / (view.height * 0.75), 0, 1) : 1;
      const atEnd = contact
        ? clamp((view.height * 0.7 - contact.top) / (view.height * 0.4), 0, 1)
        : 0;
      const theme = getTheme();
      const nightTarget = theme === "light" ? 0 : 1;
      const wide = view.width > 1024;

      // The gap between two sections that is on screen, if any.
      let gap = null;
      if (!still && !run) {
        document.querySelectorAll("[data-drive]").forEach((element) => {
          const rect = element.getBoundingClientRect();
          const progress = (view.height - rect.top) / (view.height + rect.height);
          if (!rect.height || progress <= 0 || progress >= 1) return;
          const off = Math.abs(rect.top + rect.height / 2 - view.height / 2);
          const open = clamp(1.5 - off / (view.height * 0.38), 0, 1);
          if (gap && gap.open >= open) return;
          const index = ROUTE.findIndex(({ id }) => id === element.dataset.drive);
          gap = { id: element.dataset.drive, progress, open, side: index % 2 ? 1 : -1 };
        });
      }
      const reading = past * mix(0.88, wide ? 0.42 : 0.76, atEnd);
      const dimTarget = run ? 0 : reading * (1 - (gap ? gap.open : 0));

      if (still) {
        night = nightTarget;
        dim = dimTarget;
        wanted = 0;
        playing = 0;
        time = 4;
        travel = 3;
      } else {
        time += step;
        Object.keys(effects).forEach((name) => {
          effects[name] = Math.max(0, effects[name] - step);
        });
        const scrolled = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        boosting = Math.max(0, boosting - step);
        const fast = run ? run.boost > 0 : boosting > 0;
        boost += ((fast ? 1 : 0) - boost) * (1 - Math.exp(-step * 5));
        // Scrolling down drives on, scrolling up reverses.
        const rate = step && !run ? clamp(scrolled / step / 45, -45, 70) : 0;
        rush += (rate - rush) * (1 - Math.exp(-step * 7));
        if (run) {
          const before = run.distance;
          const events = game.paused ? [] : tick(run, step);
          events.forEach(({ type }) => {
            if (SPARKS[type]) sparks.push({ color: SPARKS[type], born: time, x: run.x });
          });
          if (run.phase === "run") travel += run.distance - before;
          else travel += 9 * step;
          game.onFrame(run, events);
        } else {
          const wish = 13 + boost * 60;
          speed += (wish - speed) * (1 - Math.exp(-step * 4));
          travel += (speed + rush) * step;
        }
        const ease = (rate) => 1 - Math.exp(-step * rate);
        night += (nightTarget - night) * ease(1.8);
        dim += (dimTarget - dim) * ease(9);
        const chased = effects.wanted > 0 ? 1 : atEnd;
        wanted += ((run ? 0 : chased) - wanted) * ease(3);
        playing += ((run ? 1 : 0) - playing) * ease(4);
        steer += ((run ? 0 : pointer) - steer) * ease(2.5);
        const bend = gap ? gap.side * Math.sin(Math.PI * gap.progress) : 0;
        curve += (bend * view.width * 0.24 + Math.sin(time * 0.17) * 24 - curve) * ease(4);
        drift += (bend - drift) * ease(5);
      }

      // Wide screens keep the road beside the text; narrow ones centre it.
      const road = document.querySelector("[data-road]")?.getBoundingClientRect();
      const middle = mix(road ? road.left + road.width / 2 : view.width / 2, view.width / 2, playing);
      const calm = motionQuery.matches; // playing by choice, but without the shaking
      const streaks = calm ? 0 : clamp(boost + (Math.abs(rush) - 16) / 70, 0, 1);
      const crash = run && run.phase === "run" ? clamp(run.safe - 1, 0, 0.6) / 0.6 : 0;
      const shake = still || calm ? 0 : boost * 3 + crash * 11;
      const drop = view.height * mix(wide ? 0.36 : 0.21, 0.4, playing);
      // The game needs all three lanes on screen, however narrow it is.
      const metre = mix(drop / CAMERA_HEIGHT, Math.min(drop / CAMERA_HEIGHT, view.width / 9.8), playing);
      const carLane = run ? run.x : 0;
      const horizonX =
        middle - steer * 26 - carLane * metre * 0.2 + Math.sin(time * 47) * shake;
      const horizonY =
        view.height * mix(wide ? 0.55 : 0.45, 0.42, playing) + Math.sin(time * 61) * shake * 0.6;
      const page = PAGE_COLORS[theme];

      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.useProgram(world.program);
      gl.uniform2f(world.uniforms.uView, view.width, view.height);
      gl.uniform1f(world.uniforms.uDpr, dpr);
      gl.uniform2f(world.uniforms.uHorizon, horizonX, horizonY);
      gl.uniform1f(world.uniforms.uDrop, drop);
      gl.uniform1f(world.uniforms.uMetre, metre);
      // Wrapped, so phones with low precision do not drift.
      gl.uniform1f(world.uniforms.uTravel, travel % 1400);
      gl.uniform1f(world.uniforms.uTime, time % 1000);
      gl.uniform1f(world.uniforms.uNight, night);
      // Low on narrow screens, where the name is at the top.
      gl.uniform1f(world.uniforms.uDaySun, wide ? 0.2 : 0.075);
      gl.uniform1f(world.uniforms.uCurve, curve);
      gl.uniform1f(world.uniforms.uPan, (curve / view.height) * 0.45);
      gl.uniform1f(world.uniforms.uBoost, streaks);
      gl.uniform1f(world.uniforms.uWanted, Math.max(wanted, crash));
      gl.uniform1f(world.uniforms.uDim, dim);
      gl.uniform3fv(world.uniforms.uPage, page);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.useProgram(sprite.program);
      gl.uniform2f(sprite.uniforms.uView, view.width, view.height);
      const visible = 1 - dim;
      const haze = mixColor([1, 0.76, 0.64], [0.86, 0.3, 0.42], night);
      const tint = mixColor([1.15, 1, 1], [0.72, 0.6, 0.85], night);

      // Out over the sea and in the sky
      const alive = !still && visible > 0.15;
      if (alive && effects.fireworks > 0) {
        for (let i = 0; i < 6; i += 1) {
          const clock = time / 1.7 + i / 6;
          const age = clock % 1;
          const seed = Math.floor(clock) * 7 + i;
          const x = view.width * (0.08 + 0.84 * chance(seed));
          const y = view.height * (0.12 + 0.24 * chance(seed + 50));
          const reach = Math.min(view.width, view.height) * 0.2 * (1 - (1 - age) ** 3);
          const color = FIREWORKS[Math.floor(chance(seed + 90) * FIREWORKS.length)];
          const alpha = (1 - age) ** 1.5 * clamp(effects.fireworks, 0, 1) * visible;
          for (let spoke = 0; spoke < 20; spoke += 1) {
            const angle = (spoke / 20) * Math.PI * 2 + seed;
            const far = reach * (spoke % 2 ? 1 : 0.62);
            const size = 26 * (1.2 - age);
            drawSprite(
              "glow",
              [x + Math.cos(angle) * far, y + Math.sin(angle) * far + age * age * 60 + size / 2, size, size],
              { tint: color, alpha, glow: 1 },
            );
          }
        }
      }
      if (alive && !run) {
        // The boat turns round before it reaches the beach.
        const near = 0.05;
        const cruise = (time * 0.018) % 2;
        const out = cruise < 1 ? 1 - cruise : cruise - 1;
        const boat = metre * 0.55;
        drawSprite(
          "boat",
          [
            horizonX + metre * 16 * near + out * view.width * 0.5,
            horizonY + drop * near + boat * 0.1 + Math.sin(time * 2) * 1.5,
            cruise < 1 ? boat : -boat,
            boat / 4,
          ],
          { tint, blend: [...page, dim], alpha: 0.95 },
        );

        const flight = (time + 40) % 52;
        if (flight < 26) {
          const span = Math.min(view.width * 0.8, 620);
          const x = view.width + span / 2 - (flight / 26) * (view.width + span);
          const y = view.height * (wide ? 0.24 : 0.36) + Math.sin(time * 1.1) * 6;
          drawSprite("plane", [x, y, span, span / 8], {
            tint: mixColor([1, 1, 1], [0.95, 0.86, 0.95], night),
            blend: [...page, dim],
            lean: Math.sin(time * 0.9) * 0.02,
          });
        }

        const flock = effects.flock > 0;
        const birds = flock ? 26 : 5;
        const pass = flock ? (12 - effects.flock) / 9 : ((time + 6) % 44) / 16;
        if (pass < 1.4) {
          for (let i = 0; i < birds; i += 1) {
            const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
            const size = (wide ? 58 : 40) * (flock ? 0.8 + chance(i) : 1);
            const lag = Math.abs(row) * size * 0.85 * (flock ? 0.6 + chance(i + 9) : 1);
            const beat = Math.floor(time * 9 + i * 1.7) % 4;
            drawSprite(
              `flamingo${beat === 3 ? 1 : beat}`,
              [
                view.width * (1.1 - pass * 1.25) + lag,
                view.height * (wide ? 0.32 : 0.33) + row * size * (flock ? 0.32 : 0.42) + Math.sin(time * 2 + i) * 4,
                size,
                size,
              ],
              { tint, blend: [...page, dim] },
            );
          }
        }
      }

      const length = ROWS * SPACING;
      const items = [];
      for (let i = 0; i < ROWS; i += 1) {
        const distance = (((i * SPACING - travel) % length) + length) % length + 2.2;
        const row = Math.round((distance + travel) / SPACING);
        items.push({ distance, lamp: ((row % 3) + 3) % 3 === 0 });
      }
      if (gap) {
        const distance = (3 + 78 * (1 - gap.progress) ** 2.2) * (wide ? 1 : 1.7);
        items.push({ distance, sign: gap.id });
      }
      if (alive && !run) {
        STROLLERS.forEach((person, i) => {
          const distance = (((i * 27 + time * person.pace - travel) % 162) + 162) % 162 + 2.4;
          items.push({ distance, person });
        });
      }
      if (run && run.phase === "run") {
        run.items.forEach((thing) => {
          items.push({ distance: thing.at - run.distance + 7, thing });
        });
      }
      items.sort((a, b) => b.distance - a.distance);
      items.forEach(({ distance, lamp, sign, person, thing }) => {
        const near = 7 / distance;
        const middleX = horizonX + curve * (1 - Math.min(near, 1)) ** 2;
        const scale = metre * near;
        const y = horizonY + drop * near;
        const far = clamp(distance / length, 0, 1);
        const blend = [...mixColor(haze, page, dim), clamp(far * 0.75 + dim, 0, 1)];
        const alpha = clamp((1 - far) * 6, 0, 1) * clamp((distance - 2.2) / 1.5, 0, 1);
        if (sign) {
          // Gone before the next section needs to be read.
          const showing = clamp(gap.open * 2, 0, 1);
          drawSprite("glow", [middleX, y - scale * 1.4, scale * 17, scale * 9], {
            tint: [1, 0.3, 0.62],
            alpha: alpha * showing * visible * mix(0.12, 0.34, night),
            glow: 1,
          });
          drawSprite(sign, [middleX, y, scale * 14.4, scale * 7.4], {
            blend: [...page, dim],
            alpha: clamp((distance - 3.2) / 1.4, 0, 1) * showing,
          });
          return;
        }
        if (thing) {
          const { kind } = thing;
          const good = kind === "skill" || kind === "nitro";
          const [width, height] = SIZES[kind];
          const x = middleX + thing.x * scale;
          const float = good ? scale * (0.55 + 0.12 * Math.sin(time * 3 + thing.id)) : 0;
          const art = kind === "gator" ? `gator${Math.floor(time * 4) % 2}` : thing.label || kind;
          const shown = clamp((distance - 2.6) / 1.2, 0, 1) * clamp((150 - distance) / 30, 0, 1);
          if (good) {
            drawSprite("glow", [x, y + scale * 0.35, scale * 3.4, scale * 0.9], {
              tint: kind === "skill" ? [0.3, 0.95, 0.9] : [1, 0.3, 0.6],
              alpha: shown * 0.8,
              glow: 1,
            });
          }
          drawSprite(art, [x, y - float, scale * width, scale * height], {
            tint: good ? WHITE : tint,
            blend: [...haze, good ? 0 : far * 0.6],
            alpha: shown,
          });
          return;
        }
        if (person) {
          const x = middleX + person.side * 6 * scale;
          if (x < -scale * 3 || x > view.width + scale * 3) return;
          // They turn round with the way they walk.
          const facing = person.side * (person.pace > 0 ? -1 : 1);
          const beat = Math.floor(time * (Math.abs(person.pace) > 2 ? 9 : 5)) % WALK_FRAMES;
          drawSprite(person.name + beat, [x, y, facing * scale * 0.95, scale * 1.9], { tint, blend, alpha });
          if (person.name === "owner") {
            drawSprite(`gator${beat % 2}`, [x + facing * scale * 1.45, y + scale * 0.06, -facing * scale * 2.1, scale * 1.05], { tint, blend, alpha });
          }
          return;
        }
        [-1, 1].forEach((side) => {
          const x = middleX + side * 7.4 * scale;
          if (x < -scale * 5 || x > view.width + scale * 5) return;
          if (lamp) {
            drawSprite("lamp", [x - side * scale * 0.9, y, -side * scale * 3.6, scale * 7], { tint, blend, alpha });
            const size = scale * 4.4;
            drawSprite(
              "glow",
              [x - side * scale * 1.85, y - scale * 6.35 + size / 2, size, size],
              { tint: [1, 0.72, 0.45], alpha: alpha * night * visible * 0.75, glow: 1 },
            );
          } else {
            const sway = Math.sin(time * 1.2 + distance * 0.02 + side) * 0.012;
            drawSprite("palm", [x, y + scale * 0.1, side * scale * 5, scale * 9.6], { tint, blend, alpha, lean: sway });
          }
        });
      });

      // The car
      const carX = horizonX + (carLane + steer * 1.05 - drift * (wide ? 1.5 : 0.6)) * metre;
      const carWidth = metre * 2.35;
      const carHeight = carWidth * 0.46;
      const bounce = still ? 0 : Math.sin(time * 21) * metre * 0.004 + boost * metre * 0.02;
      const carY = horizonY + drop + metre * 0.05 - bounce;
      const turn = run ? clamp(run.lane * 3.3 - run.x, -1, 1) : pointer - steer;
      const lean = turn * (run ? 0.09 : 0.05) + drift * 0.09;

      // The police pull up on both sides, under a helicopter searchlight.
      if (wanted > 0.01) {
        const flash = 0.5 + 0.5 * Math.sin(time * 4);
        [-1, 1].forEach((side) => {
          const near = mix(2.7, 0.62 + 0.04 * Math.sin(time * 0.9 + side), wanted);
          const scale = metre * near;
          const x = horizonX + side * scale * 2.95;
          const y = horizonY + drop * near;
          drawSprite("police", [x, y, scale * 2.5, scale * 1.2], {
            blend: [...page, dim],
            alpha: clamp(wanted * 2, 0, 1),
          });
          [
            [-0.085, [1, 0.1, 0.2], flash],
            [0.085, [0.2, 0.35, 1], 1 - flash],
          ].forEach(([offset, color, power]) => {
            const size = scale * 3;
            drawSprite("glow", [x + offset * scale * 2.5, y - scale * 1.07 + size / 2, size, size], {
              tint: color,
              alpha: power * wanted * visible,
              glow: 1,
            });
          });
        });
        const size = view.height * (wide ? 0.2 : 0.13);
        const heliX = horizonX + Math.sin(time * 0.5) * view.width * 0.12 + (1 - wanted) * view.width * 0.6;
        const heliY = view.height * 0.23 + Math.sin(time * 1.3) * 8;
        const beamHeight = carY - (heliY - size * 0.12);
        drawSprite("beam", [carX, carY, metre * 4.6, beamHeight], {
          alpha: wanted * visible * mix(0.3, 0.6, night),
          tint: [1, 0.95, 0.85],
          glow: 1,
          lean: (heliX - size * 0.12 - carX) / beamHeight,
        });
        drawSprite("helicopter", [heliX, heliY, size * 1.6, size * 0.8], { blend: [...page, dim], alpha: wanted });
      }

      // Tyre smoke while drifting
      const smoke = clamp(Math.abs(drift) * 1.3 - 0.2, 0, 1) * visible;
      if (smoke > 0.01) {
        [-1, 1].forEach((side) => {
          for (let i = 0; i < 5; i += 1) {
            const age = (time * 1.3 + i / 5 + (side > 0 ? 0.1 : 0)) % 1;
            const size = metre * (0.7 + age * 2.4);
            drawSprite(
              "glow",
              [
                carX + side * carWidth * 0.33 + drift * age * metre * 2.2,
                carY + size * 0.42 - age * metre * 0.35,
                size,
                size,
              ],
              { tint: mixColor([1, 0.92, 0.9], [0.95, 0.68, 0.85], night), alpha: smoke * (1 - age) * 0.55 },
            );
          }
        });
      }
      const gator = effects.gator > 0;
      // Blinks for a moment after a crash
      const blink = run && run.phase === "run" && run.safe > 0 && Math.floor(time * 9) % 2;
      drawSprite(
        gator ? `gator${Math.floor(time * 7) % 2}` : "car",
        gator ? [carX, carY + carHeight * 0.1, carWidth * 1.35, carWidth * 0.68] : [carX, carY, carWidth, carHeight],
        {
          tint: mixColor([1.08, 1.04, 1.02], [0.94, 0.86, 0.98], night),
          blend: [...page, dim],
          alpha: blink ? 0.45 : 1,
          lean,
        },
      );
      const lights = gator ? 0 : visible * mix(0.35, 0.8, night) * (1 + boost * 0.4);
      [-1, 1].forEach((side) => {
        const size = carWidth * 0.62;
        drawSprite("glow", [carX + side * carWidth * 0.33, carY - carHeight * 0.45 + size / 2, size, size], {
          tint: [1, 0.12, 0.2],
          alpha: lights,
          glow: 1,
        });
      });
      // Tail lights on the wet road
      drawSprite("glow", [carX, carY + carHeight * 0.55, carWidth * 1.5, carHeight * 1.1], {
        tint: [1, 0.1, 0.25],
        alpha: lights * 0.6,
        glow: 1,
      });
      if (boost > 0.02) {
        [-1, 1].forEach((side) => {
          const x = carX + side * carWidth * 0.128;
          const y = carY - carHeight * 0.2;
          [
            [0.34, [0.25, 0.4, 1]],
            [0.2, [1, 0.4, 0.9]],
            [0.1, [1, 1, 1]],
          ].forEach(([scale, color], i) => {
            const size = carWidth * scale * (0.85 + 0.3 * Math.sin(time * 70 + i * 2 + side));
            drawSprite("glow", [x, y + size / 2, size, size], { tint: color, alpha: boost * visible, glow: 1 });
          });
        });
      }

      sparks = sparks.filter(({ color, born, x }) => {
        const age = (time - born) / 0.55;
        if (age >= 1) return false;
        for (let i = 0; i < 14; i += 1) {
          const angle = (i / 14) * Math.PI * 2 + born;
          const reach = metre * (0.4 + 2.2 * (1 - (1 - age) ** 2)) * (0.7 + 0.5 * chance(i));
          const size = metre * 0.8 * (1 - age);
          drawSprite(
            "glow",
            [
              horizonX + x * metre + Math.cos(angle) * reach,
              carY - carHeight * 0.6 + Math.sin(angle) * reach * 0.7 + size / 2,
              size,
              size,
            ],
            { tint: color, alpha: 1 - age, glow: 1 },
          );
        }
        return true;
      });

      if (!still) request();
    };

    function request() {
      if (!frame && !document.hidden && !gl.isContextLost()) {
        frame = window.requestAnimationFrame(draw);
      }
    }
    const wake = () => {
      previous = 0;
      request();
    };
    const handleStill = () => {
      if (motionQuery.matches) request();
    };
    const handlePointer = (event) => {
      if (event.pointerType === "touch") return;
      pointer = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1);
    };
    const handleNitro = () => {
      boosting = 1.6;
    };
    const handleRun = (event) => {
      game = event.detail;
      lastScroll = window.scrollY;
      sparks = [];
      wake();
    };
    const handleEffect = (event) => {
      if (event.detail in effects) effects[event.detail] = 12;
    };
    const handleLost = (event) => {
      event.preventDefault();
      window.cancelAnimationFrame(frame);
      frame = 0;
    };
    const handleRestored = () => {
      setup();
      wake();
    };

    try {
      setup();
    } catch (error) {
      console.error("The highway scene could not start:", error);
      canvas.classList.add("is-static");
      document.documentElement.dataset.scene = "none";
      return undefined;
    }
    delete document.documentElement.dataset.scene;
    request();

    // The plate and the signs use web fonts, which may arrive later.
    let gone = false;
    if (document.fonts) {
      Promise.all([
        document.fonts.load('36px "Anton"'),
        document.fonts.load('36px "Yellowtail"'),
      ])
        .then(() => {
          if (gone || gl.isContextLost()) return;
          Object.keys(LETTERED).forEach((name) => {
            if (textures[name]) gl.deleteTexture(textures[name]);
            delete textures[name];
          });
          handleStill();
        })
        .catch(() => {}); // the fallback fonts are already drawn
    }

    const listeners = [
      [window, "pointermove", handlePointer],
      [window, NITRO_EVENT, handleNitro],
      [window, RUN_EVENT, handleRun],
      [window, EFFECT_EVENT, handleEffect],
      [window, "scroll", handleStill],
      [window, "resize", handleStill],
      [window, THEME_EVENT, handleStill],
      [document, "visibilitychange", wake],
      [motionQuery, "change", wake],
      [canvas, "webglcontextlost", handleLost],
      [canvas, "webglcontextrestored", handleRestored],
    ];
    listeners.forEach(([target, type, handler]) =>
      target.addEventListener(type, handler, { passive: type !== "webglcontextlost" }),
    );

    return () => {
      gone = true;
      window.cancelAnimationFrame(frame);
      listeners.forEach(([target, type, handler]) =>
        target.removeEventListener(type, handler),
      );
      Object.values(textures).forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(world.program);
      gl.deleteProgram(sprite.program);
    };
  }, []);

  return <canvas ref={canvasRef} className="vice-scene" aria-hidden="true" />;
}

export default ViceScene;
