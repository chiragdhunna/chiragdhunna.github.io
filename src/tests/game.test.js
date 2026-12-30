import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { LAST_STOP, MAP, ROAD_PATH, STOPS, pointAt, progressAt } from "../components/Game/city.js";
import {
  LANE_WIDTH,
  MAX_LIVES,
  MAX_NITRO,
  OBSTACLES,
  SKILLS,
  createRun,
  fireNitro,
  steer,
  tick,
} from "../components/Game/runRules.js";
import {
  CREW,
  FLAMINGOS,
  TROPHIES,
  collect,
  completion,
  parseProgress,
} from "../components/Game/progress.js";
import { CHEATS, findCheat, typeCheat } from "../components/Game/cheats.js";
import { EMAIL, ROLES, TERMS, offerLink } from "../components/Game/offer.js";
import { STATIONS } from "../components/Game/audio.js";
import { ROUTE } from "../components/Vice/route.js";

const FRAME = 1 / 60;
const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

// The same numbers every time, so a failing game can be replayed.
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
const quietRun = () => ({ ...createRun(seeded(1)), nextRow: Infinity });
const put = (run, item) => run.items.push({ id: 1, at: run.distance + 0.5, x: 0, lane: 0, ...item });

// ── City ──
test("City: one stop for the top of the page and one for every section, all on the map", () => {
  assert.deepStrictEqual(STOPS.map(({ id }) => id), ["hero", ...ROUTE.map(({ id }) => id)]);
  STOPS.forEach(({ x, y }) => {
    assert.ok(x > 0 && x < MAP.width && y > 0 && y < MAP.height);
  });
  assert.strictEqual(ROAD_PATH.match(/C/g).length, LAST_STOP);
});

test("City: the road passes through every stop and has no jumps", () => {
  STOPS.forEach(({ x, y }, i) => {
    const point = pointAt(i);
    assert.ok(Math.hypot(point.x - x, point.y - y) < 1e-6);
  });
  for (let p = 0; p < LAST_STOP; p += 0.01) {
    const [a, b] = [pointAt(p), pointAt(p + 0.01)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 8, `jump at ${p}`);
    assert.ok(Number.isFinite(a.heading));
  }
});

test("City: positions off the road or not numbers stay on the road", () => {
  assert.deepStrictEqual(pointAt(-3), pointAt(0));
  assert.deepStrictEqual(pointAt(99), pointAt(LAST_STOP));
  assert.deepStrictEqual(pointAt(NaN), pointAt(0));
  assert.deepStrictEqual(pointAt(undefined), pointAt(0));
});

test("City: scroll positions become road positions", () => {
  const tops = [0, 1000, 3000];
  assert.strictEqual(progressAt(-50, tops), 0);
  assert.strictEqual(progressAt(500, tops), 0.5);
  assert.strictEqual(progressAt(2000, tops), 1.5);
  assert.strictEqual(progressAt(9000, tops), 2);
  assert.strictEqual(progressAt(10, []), 0);
  assert.strictEqual(progressAt(5, [0, 0, 10]), 1.5); // two sections in one place
});

// ── The Interview Run ──
test("Run: the car stays on the road and moves one lane at a time", () => {
  const run = quietRun();
  steer(run, 1);
  steer(run, 1);
  steer(run, 5);
  assert.strictEqual(run.lane, 1);
  for (let i = 0; i < 60; i += 1) tick(run, FRAME);
  assert.ok(Math.abs(run.x - LANE_WIDTH) < 1e-9);
  steer(run, -9);
  assert.strictEqual(run.lane, 0);
});

test("Run: every row leaves a lane open and never puts a pickup behind an obstacle", () => {
  for (let seed = 1; seed <= 40; seed += 1) {
    const run = createRun(seeded(seed));
    run.time = seed; // later rows are harder
    const rows = new Map();
    for (let i = 0; i < 900; i += 1) {
      run.lives = MAX_LIVES;
      tick(run, FRAME);
      run.items.forEach((item) => {
        if (!rows.has(item.at)) rows.set(item.at, new Map());
        rows.get(item.at).set(item.id, item);
      });
    }
    assert.ok(rows.size > 5);
    rows.forEach((row) => {
      const items = [...row.values()];
      const blocked = items.filter(({ kind }) => OBSTACLES.includes(kind)).map(({ lane }) => lane);
      assert.ok(new Set(blocked).size <= 2, "a lane must stay open");
      items
        .filter(({ kind }) => !OBSTACLES.includes(kind))
        .forEach(({ lane }) => assert.ok(!blocked.includes(lane)));
    });
  }
});

test("Run: edge values from the random source are safe", () => {
  [() => 0, () => 0.999999999, () => 1].forEach((random) => {
    const run = createRun(random);
    for (let i = 0; i < 600 && run.phase === "run"; i += 1) tick(run, FRAME);
    run.items.forEach(({ kind, lane }) => {
      assert.ok(kind);
      assert.ok([-1, 0, 1].includes(lane));
    });
  });
});

test("Run: a careful driver always wins, in a reasonable time", () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const run = createRun(seeded(seed * 7919));
    while (run.phase === "run" && run.time < 180) {
      const ahead = run.items.filter(({ at }) => at - run.distance > -3 && at - run.distance < 30);
      const next = Math.min(...ahead.map(({ at }) => at));
      const row = ahead.filter(({ at }) => at === next);
      const good = row.find(({ kind }) => !OBSTACLES.includes(kind));
      const blocked = row.filter((item) => item !== good).map(({ lane }) => lane);
      const lane = good ? good.lane : [run.lane, 0, -1, 1].find((l) => !blocked.includes(l));
      if (lane !== run.lane) steer(run, lane - run.lane);
      tick(run, FRAME);
    }
    assert.strictEqual(run.phase, "won", `seed ${seed}`);
    assert.strictEqual(new Set(run.got).size, SKILLS.length);
    assert.ok(run.time < 90, `seed ${seed} took ${run.time.toFixed(0)}s`);
  }
});

test("Run: a driver who never steers loses", () => {
  const run = createRun(seeded(5));
  while (run.phase === "run" && run.time < 180) tick(run, FRAME);
  assert.strictEqual(run.phase, "lost");
  assert.strictEqual(run.lives, 0);
});

test("Run: one obstacle costs one car, and a new crash needs a moment", () => {
  const run = quietRun();
  put(run, { kind: "gator" });
  put(run, { kind: "cones", id: 2, at: run.distance + 1 });
  const events = [];
  for (let i = 0; i < 40; i += 1) events.push(...tick(run, FRAME));
  assert.strictEqual(events.filter(({ type }) => type === "crash").length, 1);
  assert.strictEqual(run.lives, MAX_LIVES - 1);
});

test("Run: obstacles in the next lane do not touch the car", () => {
  const run = quietRun();
  put(run, { kind: "legacy", lane: 1, x: LANE_WIDTH });
  for (let i = 0; i < 40; i += 1) assert.deepStrictEqual(tick(run, FRAME), []);
  assert.strictEqual(run.items.length, 0, "and are cleared once they are behind");
});

test("Run: nitro smashes through, is limited, and cannot be wasted twice", () => {
  const run = quietRun();
  assert.strictEqual(fireNitro(run), true);
  assert.strictEqual(fireNitro(run), false);
  assert.strictEqual(run.nitro, 0);
  put(run, { kind: "debt" });
  assert.deepStrictEqual(tick(run, FRAME), [{ type: "smash", kind: "debt" }]);
  assert.strictEqual(run.lives, MAX_LIVES);
  run.boost = 0;
  assert.strictEqual(fireNitro(run), false, "none left");
  for (let i = 0; i < 6; i += 1) {
    put(run, { kind: "nitro" });
    tick(run, FRAME);
  }
  assert.strictEqual(run.nitro, MAX_NITRO);
});

test("Run: a frozen tab or a bad clock does not skip the road", () => {
  const run = quietRun();
  tick(run, 30);
  assert.ok(run.distance < 3);
  const before = run.distance;
  tick(run, -5);
  assert.strictEqual(run.distance, before);
});

test("Run: nothing moves after the end", () => {
  const run = quietRun();
  run.phase = "won";
  steer(run, 1);
  assert.strictEqual(fireNitro(run), false);
  assert.deepStrictEqual(tick(run, FRAME), []);
  assert.strictEqual(run.lane, 0);
  assert.strictEqual(run.distance, 0);
});

test("Run: everything that can be on the road has a picture and a size", () => {
  const scene = read("../components/Vice/ViceScene.jsx");
  const sizes = scene.match(/const SIZES = \{([\s\S]*?)\n\};/)[1];
  [...OBSTACLES, "skill", "nitro"].forEach((kind) =>
    assert.match(sizes, new RegExp(`\\b${kind}: \\[`)),
  );
  const crashes = read("../components/Game/RunGame.jsx").match(/const CRASHES = \{([\s\S]*?)\n\};/)[1];
  OBSTACLES.forEach((kind) => assert.match(crashes, new RegExp(`\\b${kind}: "`)));
});

// ── Progress ──
const fresh = () => parseProgress(null);

test("Progress: broken or edited storage never breaks the page", () => {
  const empty = { trophies: [], flamingos: [], crew: [], best: 0 };
  [null, undefined, "", "{", "null", "5", '"x"', "[]", '{"trophies":5}', '{"best":"9"}', '{"best":-4}'].forEach(
    (text) => assert.deepStrictEqual(parseProgress(text), empty, String(text)),
  );
  assert.deepStrictEqual(
    parseProgress('{"trophies":["nitro","nitro","fake"],"flamingos":["about"],"best":1200.7}'),
    { trophies: ["nitro"], flamingos: ["about"], crew: [], best: 1200 },
  );
});

test("Progress: collecting twice or collecting nonsense changes nothing", () => {
  const once = collect(fresh(), "trophies", "nitro");
  assert.deepStrictEqual(once.trophies, ["nitro"]);
  assert.strictEqual(collect(once, "trophies", "nitro"), once);
  assert.strictEqual(collect(once, "trophies", "hero"), once);
  assert.strictEqual(collect(once, "flamingos", "moon"), once);
});

test("Progress: the last flamingo and the last character give a trophy", () => {
  [["flamingos", FLAMINGOS], ["crew", CREW]].forEach(([list, ids]) => {
    let state = fresh();
    ids.forEach((id, i) => {
      assert.ok(!state.trophies.includes(list), `${list} after ${i}`);
      state = collect(state, list, id);
    });
    assert.deepStrictEqual(state.trophies, [list]);
  });
});

test("Progress: 100% means every trophy, and nothing less", () => {
  let state = fresh();
  assert.strictEqual(completion(state), 0);
  TROPHIES.forEach(({ id }, i) => {
    assert.ok(completion(state) < 100, `after ${i}`);
    state = collect(state, "trophies", id);
  });
  assert.strictEqual(completion(state), 100);
});

test("Progress: every trophy can be won somewhere in the code", () => {
  const code = [
    "Game/GameLayer.jsx",
    "Game/RunGame.jsx",
    "Game/OfferBuilder.jsx",
    "Portfolio/Portfolio.jsx",
  ]
    .map((file) => read(`../components/${file}`))
    .join("\n");
  const automatic = [...ROUTE.map(({ id }) => id), "flamingos", "crew"];
  TROPHIES.filter(({ id }) => !automatic.includes(id)).forEach(({ id }) =>
    assert.match(code, new RegExp(`unlock\\("${id}"\\)`), id),
  );
  const page = read("../components/Portfolio/Portfolio.jsx");
  FLAMINGOS.forEach((id) => assert.match(page, new RegExp(`<Flamingo id="${id}"`)));
});

// ── Cheats ──
test("Cheats: codes work in any case and with spaces, and nothing else does", () => {
  CHEATS.forEach(({ code }) => assert.strictEqual(findCheat(` ${code.toLowerCase()} `).code, code));
  assert.strictEqual(findCheat("hire me").code, "HIREME");
  ["", "   ", null, undefined, "HIRE", "HIREMENOW", "<b>"].forEach((text) =>
    assert.strictEqual(findCheat(text), null),
  );
});

test("Cheats: codes are noticed while typing, also after other letters", () => {
  const type = (keys) => {
    let buffer = "";
    const found = [];
    keys.forEach((key) => {
      const typed = typeCheat(buffer, key);
      buffer = typed.buffer;
      if (typed.cheat) found.push(typed.cheat.code);
    });
    return found;
  };
  assert.deepStrictEqual(type([..."xxhireme"]), ["HIREME"]);
  assert.deepStrictEqual(type([..."gatorgator"]), ["GATOR", "GATOR"]);
  assert.deepStrictEqual(type([..."hire", " ", ..."me"]), [], "a space starts again");
  assert.deepStrictEqual(type([..."gat", "Shift", ..."or"]), []);
});

// ── The offer ──
test("Offer: the link opens a finished email to the right address", () => {
  ROLES.forEach((role) =>
    TERMS.forEach((terms) => {
      const url = new URL(offerLink({ role, terms, company: "Acme" }));
      assert.strictEqual(url.protocol, "mailto:");
      assert.strictEqual(url.pathname, EMAIL);
      assert.match(url.searchParams.get("subject"), new RegExp(`${role}.*Acme`));
      assert.match(url.searchParams.get("body"), /^Hi Chirag,\r\n/);
    }),
  );
});

test("Offer: a company name cannot add recipients or break the link", () => {
  const company = "A&B?bcc=spy@example.com #1\r\nBcc: spy@example.com";
  const link = offerLink({ role: ROLES[0], terms: TERMS[0], company });
  const url = new URL(link);
  assert.deepStrictEqual([...url.searchParams.keys()], ["subject", "body"]);
  assert.ok(!url.searchParams.get("subject").includes("\n"));
  assert.strictEqual(url.hash, "");
  assert.doesNotMatch(offerLink({ role: ROLES[0], terms: TERMS[0], company: "   " }), /%20at%20\b/);
});

// ── Radio and files ──
test("Radio: every pattern is one bar long and plays notes that exist", () => {
  STATIONS.forEach(({ id, chords, lead, kick, snare, hat, bass }) => {
    [kick, snare, hat, bass, lead].forEach((pattern) => assert.strictEqual(pattern.length, 16, id));
    [...lead].filter((c) => c !== ".").forEach((c) =>
      chords.forEach((chord) => assert.ok(Number.isFinite(chord[Number(c)]), id)),
    );
  });
});

test("Files: no two names in a folder differ only in upper and lower case", () => {
  // Windows and macOS would load the wrong one.
  ["Game", "Vice", "Admin", "Portfolio"].forEach((folder) => {
    const names = fs
      .readdirSync(new URL(`../components/${folder}/`, import.meta.url))
      .filter((name) => /\.jsx?$/.test(name))
      .map((name) => name.replace(/\.jsx?$/, "").toLowerCase());
    assert.strictEqual(new Set(names).size, names.length, folder);
  });
});
