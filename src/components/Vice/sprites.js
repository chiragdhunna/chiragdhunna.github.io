// Artwork for the highway, drawn once onto small canvases at start-up.

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")];
}

function gradient(ctx, from, to, stops) {
  const fill = ctx.createLinearGradient(...from, ...to);
  stops.forEach(([offset, color]) => fill.addColorStop(offset, color));
  return fill;
}

function shape(ctx, fill, draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Rear view of a low, wide supercar. 1000 x 460 units, wheels end at y = 440.
export function drawCar(plate) {
  const [canvas, ctx] = createCanvas(1024, 512);
  ctx.scale(1.024, 512 / 460);

  const mirror = (draw) => {
    draw();
    ctx.save();
    ctx.translate(1000, 0);
    ctx.scale(-1, 1);
    draw();
    ctx.restore();
  };

  // Shadow
  const shadow = ctx.createRadialGradient(500, 0, 40, 500, 0, 480);
  shadow.addColorStop(0, "rgba(10,2,20,0.95)");
  shadow.addColorStop(0.75, "rgba(10,2,20,0.75)");
  shadow.addColorStop(1, "rgba(10,2,20,0)");
  ctx.save();
  ctx.translate(0, 432);
  ctx.scale(1, 0.055);
  ctx.fillStyle = shadow;
  ctx.fillRect(0, -500, 1000, 1000);
  ctx.restore();

  // Tyres
  mirror(() => {
    shape(ctx, gradient(ctx, [92, 0], [250, 0], [[0, "#050308"], [0.5, "#1d1424"], [1, "#050308"]]), (c) => {
      c.moveTo(100, 290);
      c.lineTo(250, 290);
      c.lineTo(250, 428);
      c.quadraticCurveTo(248, 441, 232, 441);
      c.lineTo(116, 441);
      c.quadraticCurveTo(100, 441, 98, 426);
    });
  });

  // Cabin and rear glass
  shape(ctx, gradient(ctx, [0, 60], [0, 200], [[0, "#ffd3a6"], [0.12, "#e23a86"], [1, "#6b1251"]]), (c) => {
    c.moveTo(255, 205);
    c.quadraticCurveTo(320, 92, 378, 76);
    c.quadraticCurveTo(500, 58, 622, 76);
    c.quadraticCurveTo(680, 92, 745, 205);
  });
  shape(ctx, gradient(ctx, [0, 88], [0, 200], [[0, "#ffb27a"], [0.3, "#a02d79"], [0.62, "#2a0f3d"], [1, "#0d0617"]]), (c) => {
    c.moveTo(312, 200);
    c.quadraticCurveTo(356, 112, 396, 98);
    c.quadraticCurveTo(500, 84, 604, 98);
    c.quadraticCurveTo(644, 112, 688, 200);
  });
  // Engine louvres on the glass
  ctx.strokeStyle = "rgba(8,3,14,0.75)";
  ctx.lineWidth = 6;
  [136, 154, 172, 190].forEach((y, i) => {
    ctx.beginPath();
    ctx.moveTo(352 - i * 13, y);
    ctx.lineTo(648 + i * 13, y);
    ctx.stroke();
  });

  // Body with wide hips
  shape(
    ctx,
    gradient(ctx, [0, 180], [0, 400], [
      [0, "#ffcf9e"],
      [0.07, "#ff6aa5"],
      [0.3, "#d81b74"],
      [0.65, "#7c0f57"],
      [1, "#2c0628"],
    ]),
    (c) => {
      c.moveTo(70, 330);
      c.bezierCurveTo(66, 262, 88, 214, 150, 200);
      c.bezierCurveTo(230, 184, 290, 196, 330, 198);
      c.lineTo(670, 198);
      c.bezierCurveTo(710, 196, 770, 184, 850, 200);
      c.bezierCurveTo(912, 214, 934, 262, 930, 330);
      c.quadraticCurveTo(928, 372, 900, 392);
      c.lineTo(100, 392);
      c.quadraticCurveTo(72, 372, 70, 330);
    },
  );
  // Sun catching the shoulders
  mirror(() => {
    ctx.strokeStyle = "rgba(255,226,190,0.9)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(84, 268);
    ctx.bezierCurveTo(94, 224, 118, 208, 160, 203);
    ctx.bezierCurveTo(220, 192, 270, 198, 318, 202);
    ctx.stroke();
  });

  // Wing
  mirror(() => {
    shape(ctx, "#16071c", (c) => {
      c.moveTo(262, 204);
      c.lineTo(276, 160);
      c.lineTo(300, 160);
      c.lineTo(296, 204);
    });
    shape(ctx, "#2b0c30", (c) => {
      c.moveTo(108, 138);
      c.lineTo(126, 138);
      c.lineTo(130, 184);
      c.lineTo(112, 180);
    });
  });
  shape(ctx, gradient(ctx, [0, 142], [0, 168], [[0, "#ffd9b0"], [0.2, "#e02a7e"], [1, "#45093a"]]), (c) => {
    c.moveTo(112, 150);
    c.quadraticCurveTo(500, 132, 888, 150);
    c.lineTo(884, 168);
    c.quadraticCurveTo(500, 152, 116, 168);
  });

  // Dark rear panel
  shape(ctx, "#12061a", (c) => {
    c.moveTo(108, 232);
    c.lineTo(892, 232);
    c.lineTo(866, 334);
    c.lineTo(134, 334);
  });
  ctx.fillStyle = "rgba(255,120,170,0.12)";
  for (let y = 274; y < 330; y += 9) ctx.fillRect(150, y, 700, 2);

  // Light bar
  ctx.save();
  ctx.shadowColor = "#ff2436";
  ctx.shadowBlur = 34;
  shape(ctx, "#ff3040", (c) => {
    c.moveTo(118, 238);
    c.lineTo(882, 238);
    c.lineTo(872, 262);
    c.lineTo(730, 256);
    c.lineTo(270, 256);
    c.lineTo(128, 262);
  });
  ctx.restore();
  ctx.fillStyle = "#ffd6cc";
  ctx.fillRect(136, 244, 728, 5);

  // Number plate
  ctx.fillStyle = "#fff1dc";
  ctx.beginPath();
  ctx.rect(408, 276, 184, 50);
  ctx.fill();
  ctx.strokeStyle = "#ff4f9a";
  ctx.lineWidth = 4;
  ctx.strokeRect(412, 280, 176, 42);
  ctx.fillStyle = "#3a0c46";
  ctx.font = '36px "Anton", "Arial Narrow", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(plate, 500, 303, 160);

  // Diffuser and exhausts
  shape(ctx, "#08030d", (c) => {
    c.moveTo(236, 340);
    c.lineTo(764, 340);
    c.lineTo(728, 412);
    c.lineTo(272, 412);
  });
  ctx.fillStyle = "#33173b";
  [330, 415, 500, 585, 670].forEach((x) => ctx.fillRect(x - 3, 346, 6, 66));
  [372, 628].forEach((x) => {
    [[25, "#d9c3d6"], [20, "#3a2440"], [15, "#050208"]].forEach(([radius, color]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, 368, radius, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  return canvas;
}

export function drawPalm() {
  const [canvas, ctx] = createCanvas(512, 1024);
  // Trunk: a slow curve that narrows towards the crown.
  const trunk = (t) => [238 + 46 * Math.sin(t * 1.9) * t, 1024 - 740 * t];
  for (let i = 0; i < 74; i += 1) {
    const t = i / 74;
    const [x, y] = trunk(t);
    const half = 15 - 7 * t + (i % 2) * 1.6 + 7 * Math.exp(-t * 14);
    ctx.fillStyle = gradient(ctx, [x - half, 0], [x + half, 0], [[0, "#2a0f38"], [0.7, "#5b2150"], [1, "#ff8b7a"]]);
    ctx.fillRect(x - half, y - 11, half * 2, 12);
  }
  const [cx, cy] = trunk(1);
  const fronds = [-3.35, -3.0, -2.62, -2.25, -1.9, -1.57, -1.2, -0.85, -0.5, -0.12, 0.25, 3.0 - 6.6];
  fronds.forEach((angle, index) => {
    const length = 205 + (index % 3) * 22;
    let previous = null;
    for (let i = 0; i <= 46; i += 1) {
      const t = i / 46;
      const x = cx + Math.cos(angle) * length * t;
      const y = cy + Math.sin(angle) * length * t * 0.85 + 190 * t * t;
      if (previous) {
        const heading = Math.atan2(y - previous[1], x - previous[0]);
        const leaf = 66 * Math.sin(Math.PI * (0.1 + 0.86 * t));
        [-1, 1].forEach((side) => {
          const lean = heading + side * (0.95 - 0.35 * t);
          const tipX = x + Math.cos(lean) * leaf;
          const tipY = y + Math.sin(lean) * leaf + leaf * 0.28;
          ctx.strokeStyle = tipY < y ? "#a23a63" : "#2c0f3b";
          ctx.lineWidth = 4.2 - 2 * t;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + Math.cos(lean) * leaf * 0.6, y + Math.sin(lean) * leaf * 0.6, tipX, tipY);
          ctx.stroke();
        });
        ctx.strokeStyle = "#5e1f50";
        ctx.lineWidth = 5 - 3 * t;
        ctx.beginPath();
        ctx.moveTo(...previous);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      previous = [x, y];
    }
  });
  return canvas;
}

// The arm points right; flip the width to point it left.
export function drawLamp() {
  const [canvas, ctx] = createCanvas(256, 512);
  ctx.strokeStyle = "#35143f";
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(60, 512);
  ctx.lineTo(60, 90);
  ctx.quadraticCurveTo(62, 40, 120, 38);
  ctx.lineTo(196, 38);
  ctx.stroke();
  ctx.fillStyle = "#fff0cf";
  ctx.fillRect(160, 40, 52, 10);
  return canvas;
}

export function drawGlow() {
  const [canvas, ctx] = createCanvas(128, 128);
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.25, "rgba(255,255,255,0.42)");
  glow.addColorStop(0.6, "rgba(255,255,255,0.09)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

// Overhead road sign. 1024 x 512, about 14 metres wide.
export function drawSign({ zone, note }) {
  const [canvas, ctx] = createCanvas(1024, 512);
  const steel = gradient(ctx, [0, 0], [0, 512], [[0, "#6d3b78"], [1, "#2b1238"]]);
  ctx.fillStyle = steel;
  ctx.fillRect(34, 70, 22, 442);
  ctx.fillRect(968, 70, 22, 442);
  ctx.fillRect(34, 92, 956, 12);
  ctx.fillRect(34, 172, 956, 12);
  ctx.strokeStyle = "#4d2459";
  ctx.lineWidth = 6;
  for (let x = 50; x < 960; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 98);
    ctx.lineTo(x + 28, 178);
    ctx.lineTo(x + 56, 98);
    ctx.stroke();
  }
  ctx.fillStyle = "#1a0b30";
  ctx.fillRect(112, 24, 800, 236);
  ctx.save();
  ctx.shadowColor = "#ff5ba3";
  ctx.shadowBlur = 22;
  ctx.strokeStyle = "#ff7db7";
  ctx.lineWidth = 7;
  ctx.strokeRect(126, 38, 772, 208);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff3ea";
  ctx.font = '112px "Anton", "Arial Narrow", sans-serif';
  ctx.fillText(zone.toUpperCase(), 512, 116, 720);
  ctx.fillStyle = "#ffb45e";
  ctx.font = '56px "Yellowtail", cursive';
  ctx.fillText(note, 512, 206, 700);
  return canvas;
}

// Rear view of a saloon, same units as drawCar. Police cars have lights on top.
export function drawSaloon({ roof, body, text = "", police = false }) {
  const [canvas, ctx] = createCanvas(1024, 512);
  ctx.scale(1.024, 512 / 460);
  ctx.fillStyle = "rgba(8,2,18,0.8)";
  ctx.beginPath();
  ctx.ellipse(500, 434, 400, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0a0610";
  ctx.fillRect(150, 320, 110, 118);
  ctx.fillRect(740, 320, 110, 118);
  shape(ctx, roof, (c) => {
    c.moveTo(255, 190);
    c.quadraticCurveTo(300, 80, 350, 72);
    c.lineTo(650, 72);
    c.quadraticCurveTo(700, 80, 745, 190);
  });
  shape(ctx, gradient(ctx, [0, 86], [0, 186], [[0, "#8a3b7c"], [1, "#150a24"]]), (c) => {
    c.moveTo(300, 184);
    c.quadraticCurveTo(334, 98, 366, 90);
    c.lineTo(634, 90);
    c.quadraticCurveTo(666, 98, 700, 184);
  });
  shape(ctx, gradient(ctx, [0, 184], [0, 400], [[0, body[0]], [0.12, body[1]], [1, body[2]]]), (c) => {
    c.moveTo(130, 300);
    c.quadraticCurveTo(136, 200, 220, 190);
    c.lineTo(780, 190);
    c.quadraticCurveTo(864, 200, 870, 300);
    c.lineTo(860, 392);
    c.lineTo(140, 392);
  });
  ctx.fillStyle = "#f3ebf2";
  ctx.font = '58px "Anton", "Arial Narrow", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 500, 236);
  ctx.fillStyle = "#ff3040";
  ctx.fillRect(152, 268, 120, 34);
  ctx.fillRect(728, 268, 120, 34);
  ctx.fillStyle = "#c9bccd";
  ctx.fillRect(150, 340, 700, 22);
  if (!police) return canvas;
  // Roof lights
  ctx.fillStyle = "#1a0b22";
  ctx.fillRect(340, 58, 320, 16);
  ctx.fillStyle = "#ff2a45";
  ctx.fillRect(348, 38, 130, 24);
  ctx.fillStyle = "#3a63ff";
  ctx.fillRect(522, 38, 130, 24);
  return canvas;
}

// Side view; the rotor is drawn wide and thin because it is spinning.
export function drawHelicopter() {
  const [canvas, ctx] = createCanvas(512, 256);
  const body = "#1a0c2a";
  shape(ctx, body, (c) => {
    c.moveTo(120, 128);
    c.quadraticCurveTo(136, 78, 210, 76);
    c.quadraticCurveTo(286, 76, 300, 112);
    c.lineTo(470, 100);
    c.lineTo(476, 112);
    c.lineTo(296, 152);
    c.quadraticCurveTo(250, 178, 186, 172);
    c.quadraticCurveTo(128, 166, 120, 128);
  });
  shape(ctx, body, (c) => {
    c.moveTo(452, 104);
    c.lineTo(484, 58);
    c.lineTo(496, 60);
    c.lineTo(480, 116);
  });
  shape(ctx, "#c94f86", (c) => {
    c.moveTo(132, 126);
    c.quadraticCurveTo(146, 90, 192, 88);
    c.lineTo(192, 126);
  });
  ctx.fillStyle = body;
  ctx.fillRect(206, 54, 10, 26);
  ctx.strokeStyle = body;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(136, 204);
  ctx.lineTo(276, 204);
  ctx.moveTo(170, 170);
  ctx.lineTo(162, 204);
  ctx.moveTo(240, 168);
  ctx.lineTo(248, 204);
  ctx.stroke();
  ctx.fillStyle = gradient(ctx, [0, 0], [430, 0], [
    [0, "rgba(255,200,220,0)"],
    [0.2, "rgba(60,26,80,0.75)"],
    [0.8, "rgba(60,26,80,0.75)"],
    [1, "rgba(255,200,220,0)"],
  ]);
  ctx.fillRect(4, 48, 424, 8);
  return canvas;
}

// Searchlight: narrow at the top, wide on the ground.
export function drawBeam() {
  const [canvas, ctx] = createCanvas(256, 512);
  ctx.filter = "blur(6px)";
  shape(ctx, gradient(ctx, [0, 0], [0, 512], [[0, "rgba(255,255,255,0.75)"], [1, "rgba(255,255,255,0.16)"]]), (c) => {
    c.moveTo(122, 4);
    c.lineTo(134, 4);
    c.lineTo(236, 500);
    c.lineTo(20, 500);
  });
  return canvas;
}

export const drawPolice = () =>
  drawSaloon({ roof: "#f3ebf2", body: ["#4b3a5e", "#1c1429", "#07040d"], text: "POLICE", police: true });

function label(ctx, text, x, y, width, size, color) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.font = `${size}px "Anton", "Arial Narrow", sans-serif`;
  ctx.fillText(text, x, y + size * 0.06, width);
}

function line(ctx, color, width, points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
}

function dot(ctx, color, x, y, rx, ry = rx, turn = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

// Rear view of a box truck with what it carries on the doors.
export function drawTruck(words, color) {
  const [canvas, ctx] = createCanvas(512, 512);
  dot(ctx, "rgba(8,2,18,0.8)", 256, 496, 236, 14);
  ctx.fillStyle = "#0a0610";
  ctx.fillRect(66, 420, 70, 78);
  ctx.fillRect(376, 420, 70, 78);
  ctx.fillStyle = gradient(ctx, [40, 0], [472, 0], [[0, "#3a1648"], [0.5, color], [0.93, color], [1, "#ffd9a8"]]);
  ctx.fillRect(40, 24, 432, 400);
  ctx.fillStyle = "rgba(20,6,30,0.35)";
  ctx.fillRect(253, 40, 6, 370);
  ctx.strokeStyle = "rgba(20,6,30,0.45)";
  ctx.lineWidth = 6;
  ctx.strokeRect(56, 40, 400, 368);
  ctx.fillStyle = "#1a0b22";
  ctx.fillRect(40, 418, 432, 34);
  ctx.fillStyle = "#ff3040";
  ctx.fillRect(52, 424, 62, 20);
  ctx.fillRect(398, 424, 62, 20);
  ctx.save();
  ctx.translate(256, 210);
  ctx.rotate(-0.08);
  ctx.fillStyle = "#1a0b22";
  ctx.fillRect(-186, -92, 372, 184);
  ctx.strokeStyle = "#ffb45e";
  ctx.lineWidth = 6;
  ctx.strokeRect(-176, -82, 352, 164);
  words.forEach((word, i) => label(ctx, word, 0, -36 + i * 74, 320, 72, i ? "#ffb45e" : "#fff3ea"));
  ctx.restore();
  return canvas;
}

export function drawCones() {
  const [canvas, ctx] = createCanvas(512, 256);
  [96, 256, 416].forEach((x) => {
    dot(ctx, "rgba(8,2,18,0.6)", x, 236, 66, 10);
    ctx.fillStyle = "#c2410c";
    ctx.fillRect(x - 56, 218, 112, 18);
    shape(ctx, gradient(ctx, [x - 40, 0], [x + 40, 0], [[0, "#b9340a"], [0.7, "#ff7a2f"], [1, "#ffd0a0"]]), (c) => {
      c.moveTo(x - 38, 220);
      c.lineTo(x - 9, 40);
      c.lineTo(x + 9, 40);
      c.lineTo(x + 38, 220);
    });
    shape(ctx, "#fff3ea", (c) => {
      c.moveTo(x - 27, 150);
      c.lineTo(x - 18, 96);
      c.lineTo(x + 18, 96);
      c.lineTo(x + 27, 150);
    });
  });
  return canvas;
}

// Side view, facing left. In sunglasses, because of the city it lives in.
export function drawGator(phase = 0) {
  const [canvas, ctx] = createCanvas(512, 256);
  const swing = phase ? 14 : -14;
  dot(ctx, "rgba(8,2,18,0.55)", 270, 226, 220, 12);
  const back = gradient(ctx, [0, 90], [0, 220], [[0, "#8fe388"], [0.25, "#2f9e62"], [1, "#0d3b3a"]]);
  line(ctx, "#145447", 26, [[190, 176], [190 + swing, 218]]);
  line(ctx, "#145447", 26, [[330, 176], [330 - swing, 218]]);
  shape(ctx, back, (c) => {
    c.moveTo(160, 124);
    c.quadraticCurveTo(250, 78, 350, 122);
    c.quadraticCurveTo(430, 150, 504, 108 + swing);
    c.quadraticCurveTo(452, 196, 346, 196);
    c.lineTo(176, 198);
    c.quadraticCurveTo(140, 180, 160, 124);
  });
  for (let i = 0; i < 9; i += 1) {
    const x = 196 + i * 27;
    const y = 104 + Math.abs(i - 2.5) * 5;
    shape(ctx, "#c8f7a6", (c) => {
      c.moveTo(x - 10, y + 6);
      c.lineTo(x + 3, y - 15);
      c.lineTo(x + 13, y + 9);
    });
  }
  line(ctx, "#1f7a55", 28, [[214, 184], [214 - swing, 220]]);
  line(ctx, "#1f7a55", 28, [[306, 184], [306 + swing, 220]]);
  // Head: long jaws, half open
  shape(ctx, "#a4243b", (c) => {
    c.moveTo(178, 158);
    c.lineTo(26, 166);
    c.lineTo(172, 176);
  });
  shape(ctx, back, (c) => {
    c.moveTo(192, 106);
    c.quadraticCurveTo(150, 84, 116, 116);
    c.lineTo(30, 130);
    c.quadraticCurveTo(2, 138, 14, 156);
    c.lineTo(190, 160);
  });
  shape(ctx, "#1f7a55", (c) => {
    c.moveTo(24, 172);
    c.lineTo(190, 168);
    c.lineTo(190, 198);
    c.quadraticCurveTo(90, 202, 24, 184);
  });
  ctx.fillStyle = "#fff3ea";
  for (let x = 32; x < 160; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 156);
    ctx.lineTo(x + 6, 168);
    ctx.lineTo(x + 12, 156);
    ctx.fill();
  }
  shape(ctx, "#12061a", (c) => {
    c.moveTo(108, 100);
    c.lineTo(182, 96);
    c.lineTo(176, 124);
    c.quadraticCurveTo(146, 138, 116, 124);
  });
  line(ctx, "#ff5ba3", 5, [[122, 108], [150, 106]]);
  return canvas;
}

// Neon board that floats over the road in the driving game.
export function drawPickup(text, color) {
  const [canvas, ctx] = createCanvas(512, 256);
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 30;
  ctx.strokeStyle = color;
  ctx.fillStyle = "rgba(20,8,40,0.94)";
  ctx.lineWidth = 12;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(66, 44);
  ctx.lineTo(446, 44);
  ctx.lineTo(482, 128);
  ctx.lineTo(446, 212);
  ctx.lineTo(66, 212);
  ctx.lineTo(30, 128);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  label(ctx, text.toUpperCase(), 256, 134, 370, 104, "#fff3ea");
  return canvas;
}

const PEOPLE = {
  // A shirt and hat for the tourist, a ponytail for the runner, and so on.
  tourist: { skin: "#e2a07a", top: "#ff7a59", legs: "#e8d9b0", shoes: "#3a1648", hat: "#ffe2a8", short: true, bag: "#5b1470" },
  runner: { skin: "#9c5a3c", top: "#22c7c0", legs: "#2a1038", shoes: "#ff5ba3", tail: "#1c0b26", band: "#ffb45e", fast: true },
  skater: { skin: "#c98058", top: "#ffd23f", legs: "#4a3aa8", shoes: "#fff3ea", hat: "#d81b74", cap: true, board: true },
  owner: { skin: "#7d432b", top: "#fff3ea", legs: "#c92f74", shoes: "#2a1038", tail: "#2b1020", short: true, leash: true },
};
export const PEOPLE_NAMES = Object.keys(PEOPLE);
export const WALK_FRAMES = 4;

// Side view, walking right. Feet at y = 500, about 1.8 metres tall.
export function drawPerson(name, frame) {
  const look = PEOPLE[name];
  const [canvas, ctx] = createCanvas(256, 512);
  const swing = look.board ? 0.35 : Math.sin((frame / WALK_FRAMES) * Math.PI * 2);
  const stride = look.fast ? 58 : 38;
  const hipY = look.board ? 318 : 292 + Math.abs(swing) * 6;
  const chest = [132, hipY - 120];
  const hip = [122, hipY];
  const floor = look.board ? 470 : 492;
  dot(ctx, "rgba(8,2,18,0.45)", 126, 500, 70, 8);

  const leg = (side, shade) => {
    const foot = [hip[0] + side * swing * stride + (look.board ? side * 40 : 0), floor - Math.max(0, side * swing) * (look.fast ? 34 : 14)];
    const knee = [(hip[0] + foot[0]) / 2 + 12, (hip[1] + foot[1]) / 2 - 4];
    line(ctx, look.short ? look.skin : look.legs, 25, [hip, knee, foot]);
    if (look.short) line(ctx, look.legs, 36, [hip, knee]);
    line(ctx, look.shoes, 19, [[foot[0] - 4, foot[1]], [foot[0] + 22, foot[1]]]);
    if (shade) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "rgba(42,10,60,0.45)";
      ctx.fillRect(0, hip[1] - 20, 256, 240);
      ctx.globalCompositeOperation = "source-over";
    }
  };
  const arm = (side) => {
    const reach = look.fast ? 46 : 30;
    const hand = look.leash && side > 0 ? [196, chest[1] + 92] : [chest[0] + side * -swing * reach + 6, chest[1] + (look.fast ? 62 : 104)];
    const elbow = [(chest[0] + hand[0]) / 2 - 12, chest[1] + 58];
    line(ctx, look.skin, 19, [[chest[0], chest[1] + 6], elbow, hand]);
    line(ctx, look.top, 27, [[chest[0], chest[1] + 6], [(chest[0] + elbow[0]) / 2, chest[1] + 34]]);
    if (look.leash && side > 0) line(ctx, "#ffb45e", 4, [hand, [250, chest[1] + 150]]);
  };

  arm(-1);
  leg(-1, true);
  leg(1, false);
  shape(ctx, gradient(ctx, [90, 0], [166, 0], [[0, "#4a1766"], [0.45, look.top], [1, look.top]]), (c) => {
    c.moveTo(chest[0] - 34, chest[1]);
    c.quadraticCurveTo(chest[0], chest[1] - 26, chest[0] + 30, chest[1]);
    c.lineTo(hip[0] + 32, hip[1] + 14);
    c.lineTo(hip[0] - 30, hip[1] + 14);
  });
  if (look.bag) {
    line(ctx, look.bag, 7, [[chest[0] - 22, chest[1]], [hip[0] + 30, hip[1] - 16]]);
    ctx.fillStyle = "#1a0b22";
    ctx.fillRect(hip[0] + 14, hip[1] - 32, 40, 28);
    dot(ctx, "#7ff0e4", hip[0] + 36, hip[1] - 18, 8);
  }
  // Head
  const head = [140, chest[1] - 54];
  line(ctx, look.skin, 20, [[chest[0] + 2, chest[1] - 8], [head[0] - 2, head[1] + 18]]);
  dot(ctx, look.skin, head[0], head[1], 28, 33);
  dot(ctx, look.tail || "#2b1020", head[0] - 7, head[1] - 14, 29, 25);
  dot(ctx, look.skin, head[0] + 12, head[1] + 6, 18, 22);
  if (look.tail) line(ctx, look.tail, 15, [[head[0] - 28, head[1] - 12], [head[0] - 52 - swing * 6, head[1] + 16], [head[0] - 50 - swing * 14, head[1] + 44]]);
  if (look.band) line(ctx, look.band, 8, [[head[0] - 26, head[1] - 14], [head[0] + 24, head[1] - 12]]);
  line(ctx, "#12061a", 11, [[head[0] + 8, head[1] - 2], [head[0] + 29, head[1] - 2]]);
  if (look.hat) {
    dot(ctx, look.hat, head[0] - 2, head[1] - 22, 30, 21);
    line(ctx, look.hat, 10, look.cap ? [[head[0], head[1] - 16], [head[0] - 48, head[1] - 12]] : [[head[0] - 48, head[1] - 14], [head[0] + 46, head[1] - 14]]);
  }
  arm(1);
  if (look.board) {
    line(ctx, "#ff5ba3", 14, [[52, 474], [70, 484], [186, 484], [206, 474]]);
    [84, 172].forEach((x) => dot(ctx, "#fff3ea", x, 494, 8));
  }
  // Sunset on the side that faces it
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = gradient(ctx, [120, 0], [210, 0], [[0, "rgba(255,160,90,0)"], [1, "rgba(255,170,100,0.6)"]]);
  ctx.fillRect(0, 0, 256, 488);
  return canvas;
}

export const FLAP_FRAMES = 3;
export function drawFlyingFlamingo(frame) {
  const [canvas, ctx] = createCanvas(128, 128);
  const lift = [-34, 0, 30][frame];
  line(ctx, "#ff7db7", 7, [[64, 66], [34, 62], [16, 68]]);
  dot(ctx, "#ff7db7", 15, 68, 7, 6);
  line(ctx, "#2a1038", 5, [[10, 70], [4, 76]]);
  line(ctx, "#ff9a7a", 3, [[84, 68], [122, 74]]);
  dot(ctx, "#ff5ba3", 70, 66, 21, 10);
  shape(ctx, "#ff8fc0", (c) => {
    c.moveTo(54, 64);
    c.quadraticCurveTo(66, 58 + lift * 1.1, 84, 62 + lift * 1.6);
    c.quadraticCurveTo(82, 60 + lift * 0.5, 84, 68);
  });
  line(ctx, "#2a1038", 4, [[70, 62 + lift * 1.15], [84, 62 + lift * 1.6]]);
  return canvas;
}

// A little plane, flying left, with a banner behind it.
export function drawPlane(text) {
  const [canvas, ctx] = createCanvas(1024, 128);
  line(ctx, "rgba(255,243,234,0.8)", 2, [[150, 66], [236, 66]]);
  const banner = (c) => {
    c.moveTo(236, 30);
    for (let x = 236; x <= 1010; x += 18) c.lineTo(x, 30 + Math.sin(x / 62) * 7);
    c.lineTo(992, 66);
    for (let x = 1010; x >= 236; x -= 18) c.lineTo(x, 102 + Math.sin(x / 62) * 7);
  };
  shape(ctx, "#fff3ea", banner);
  ctx.strokeStyle = "#ff5ba3";
  ctx.lineWidth = 5;
  ctx.stroke();
  label(ctx, text, 616, 70, 700, 56, "#8a0f55");
  shape(ctx, gradient(ctx, [0, 40], [0, 84], [[0, "#ffd9b0"], [0.4, "#ff5ba3"], [1, "#5b1470"]]), (c) => {
    c.moveTo(18, 62);
    c.quadraticCurveTo(30, 42, 74, 44);
    c.lineTo(136, 54);
    c.lineTo(150, 28);
    c.lineTo(158, 28);
    c.lineTo(154, 68);
    c.quadraticCurveTo(80, 90, 30, 78);
  });
  shape(ctx, "#2a1038", (c) => {
    c.moveTo(44, 46);
    c.quadraticCurveTo(58, 28, 78, 45);
  });
  line(ctx, "#ffb45e", 8, [[48, 66], [104, 72]]);
  dot(ctx, "rgba(255,243,234,0.55)", 15, 62, 4, 30);
  return canvas;
}

// Speedboat with its wake, heading left.
export function drawBoat() {
  const [canvas, ctx] = createCanvas(256, 64);
  shape(ctx, "rgba(255,236,225,0.75)", (c) => {
    c.moveTo(70, 56);
    c.quadraticCurveTo(170, 34, 254, 54);
    c.lineTo(254, 60);
    c.lineTo(66, 60);
  });
  shape(ctx, "#fff3ea", (c) => {
    c.moveTo(8, 34);
    c.lineTo(112, 38);
    c.lineTo(108, 56);
    c.lineTo(36, 56);
  });
  ctx.fillStyle = "#ff5ba3";
  ctx.fillRect(26, 44, 84, 5);
  shape(ctx, "#2a1038", (c) => {
    c.moveTo(48, 36);
    c.lineTo(62, 20);
    c.lineTo(84, 22);
    c.lineTo(82, 37);
  });
  return canvas;
}
