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

// Rear view of a police saloon, same units as drawCar.
export function drawPolice() {
  const [canvas, ctx] = createCanvas(1024, 512);
  ctx.scale(1.024, 512 / 460);
  ctx.fillStyle = "rgba(8,2,18,0.8)";
  ctx.beginPath();
  ctx.ellipse(500, 434, 400, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#0a0610";
  ctx.fillRect(150, 320, 110, 118);
  ctx.fillRect(740, 320, 110, 118);
  shape(ctx, "#f3ebf2", (c) => {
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
  shape(ctx, gradient(ctx, [0, 184], [0, 400], [[0, "#4b3a5e"], [0.12, "#1c1429"], [1, "#07040d"]]), (c) => {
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
  ctx.fillText("POLICE", 500, 236);
  ctx.fillStyle = "#ff3040";
  ctx.fillRect(152, 268, 120, 34);
  ctx.fillRect(728, 268, 120, 34);
  ctx.fillStyle = "#c9bccd";
  ctx.fillRect(150, 340, 700, 22);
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
