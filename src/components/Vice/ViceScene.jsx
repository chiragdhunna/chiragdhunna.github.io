import React, { useEffect, useRef } from "react";
import {
  quadVertex,
  spriteFragment,
  spriteVertex,
  worldFragment,
} from "./shaders";
import {
  drawBeam,
  drawCar,
  drawGlow,
  drawHelicopter,
  drawLamp,
  drawPalm,
  drawPolice,
  drawSign,
} from "./sprites";
import { ROUTE } from "./route";
import { THEME_EVENT, getTheme } from "../../utils/theme";
import "./ViceScene.css";

export const NITRO_EVENT = "vice:nitro";

const PAGE_COLORS = { dark: [0.051, 0.027, 0.094], light: [1, 0.945, 0.902] };
const CAMERA_HEIGHT = 2.2; // metres
const SPACING = 11; // metres between things beside the road
const ROWS = 15;
const WHITE = [1, 1, 1];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const mix = (a, b, t) => a + (b - a) * t;
const mixColor = (a, b, t) => a.map((value, i) => mix(value, b[i], t));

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
 */
function ViceScene() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext("webgl", { alpha: false, antialias: false });
    if (!gl) {
      canvas.classList.add("is-static");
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

    // Everything with words on it. Drawn again once the web fonts arrive.
    const drawLettering = () => {
      const lettering = { car: drawCar("CHIRAG"), police: drawPolice() };
      ROUTE.forEach((stop) => {
        lettering[stop.id] = drawSign(stop);
      });
      Object.entries(lettering).forEach(([name, canvas2d]) => {
        if (textures[name]) gl.deleteTexture(textures[name]);
        textures[name] = createTexture(gl, canvas2d);
      });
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
      textures = {
        palm: createTexture(gl, drawPalm()),
        lamp: createTexture(gl, drawLamp()),
        glow: createTexture(gl, drawGlow()),
        helicopter: createTexture(gl, drawHelicopter()),
        beam: createTexture(gl, drawBeam()),
      };
      drawLettering();
    };

    const drawSprite = (name, rect, options = {}) => {
      const { tint = WHITE, blend = [0, 0, 0, 0], alpha = 1, glow = 0, lean = 0 } = options;
      gl.bindTexture(gl.TEXTURE_2D, textures[name]);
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
      const still = motionQuery.matches;

      // Behind the reading sections half the frames are enough.
      if (!still && dim > 0.8 && !skipped) {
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
      if (!still) {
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
      const dimTarget = reading * (1 - (gap ? gap.open : 0));

      if (still) {
        night = nightTarget;
        dim = dimTarget;
        wanted = 0;
        time = 4;
        travel = 3;
      } else {
        time += step;
        const scrolled = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        boosting = Math.max(0, boosting - step);
        boost += ((boosting > 0 ? 1 : 0) - boost) * (1 - Math.exp(-step * 5));
        // Scrolling down drives on, scrolling up reverses.
        const rate = step ? clamp(scrolled / step / 45, -45, 70) : 0;
        rush += (rate - rush) * (1 - Math.exp(-step * 7));
        const wish = 13 + boost * 60;
        speed += (wish - speed) * (1 - Math.exp(-step * 4));
        travel += (speed + rush) * step;
        const ease = (rate) => 1 - Math.exp(-step * rate);
        night += (nightTarget - night) * ease(1.8);
        dim += (dimTarget - dim) * ease(9);
        wanted += (atEnd - wanted) * ease(3);
        steer += (pointer - steer) * ease(2.5);
        const bend = gap ? gap.side * Math.sin(Math.PI * gap.progress) : 0;
        curve += (bend * view.width * 0.24 + Math.sin(time * 0.17) * 24 - curve) * ease(4);
        drift += (bend - drift) * ease(5);
      }

      // Wide screens keep the road beside the text; narrow ones centre it.
      const road = document.querySelector("[data-road]")?.getBoundingClientRect();
      const middle = road ? road.left + road.width / 2 : view.width / 2;
      const streaks = clamp(boost + (Math.abs(rush) - 16) / 70, 0, 1);
      const shake = still ? 0 : boost * 3;
      const horizonX = middle - steer * 26 + Math.sin(time * 47) * shake;
      const horizonY = view.height * (wide ? 0.55 : 0.45) + Math.sin(time * 61) * shake * 0.6;
      const drop = view.height * (wide ? 0.36 : 0.21);
      const metre = drop / CAMERA_HEIGHT;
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
      gl.uniform1f(world.uniforms.uWanted, wanted);
      gl.uniform1f(world.uniforms.uDim, dim);
      gl.uniform3fv(world.uniforms.uPage, page);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.useProgram(sprite.program);
      gl.uniform2f(sprite.uniforms.uView, view.width, view.height);
      const visible = 1 - dim;
      const haze = mixColor([1, 0.76, 0.64], [0.86, 0.3, 0.42], night);
      const tint = mixColor([1.15, 1, 1], [0.72, 0.6, 0.85], night);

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
      items.sort((a, b) => b.distance - a.distance);
      items.forEach(({ distance, lamp, sign }) => {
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
      const carX = horizonX + (steer * 1.05 - drift * (wide ? 1.5 : 0.6)) * metre;
      const carWidth = metre * 2.35;
      const carHeight = carWidth * 0.46;
      const bounce = still ? 0 : Math.sin(time * 21) * metre * 0.004 + boost * metre * 0.02;
      const carY = horizonY + drop + metre * 0.05 - bounce;
      const lean = (pointer - steer) * 0.05 + drift * 0.09;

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
      const carBlend = [...page, dim];
      drawSprite("car", [carX, carY, carWidth, carHeight], {
        tint: mixColor([1.08, 1.04, 1.02], [0.94, 0.86, 0.98], night),
        blend: carBlend,
        lean,
      });
      const lights = visible * mix(0.35, 0.8, night) * (1 + boost * 0.4);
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
      return undefined;
    }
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
          drawLettering();
          handleStill();
        })
        .catch(() => {}); // the fallback fonts are already drawn
    }

    const listeners = [
      [window, "pointermove", handlePointer],
      [window, NITRO_EVENT, handleNitro],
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
