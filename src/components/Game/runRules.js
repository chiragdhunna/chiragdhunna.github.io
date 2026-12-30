// Rules of "The Interview Run". No drawing and no DOM: the scene calls tick()
// once a frame and draws whatever is in `items`. Distances are in metres.
export const LANE_WIDTH = 3.3;
export const MAX_LIVES = 3;
export const MAX_NITRO = 3;
export const BOOST_SECONDS = 2.2;

export const SKILLS = [
  "Python",
  "RAG",
  "LangGraph",
  "MCP",
  "PyTorch",
  "AWS",
  "Azure",
  "Docker",
  "FastAPI",
  "Spring Boot",
];

// The three trucks carry the enemies of every project.
export const OBSTACLES = ["legacy", "scope", "debt", "saloon", "gator", "cones"];

const FIRST_ROW = 90;
const SIGHT = 160;
const START_SPEED = 21;
const TOP_SPEED = 38;
const BOOST_SPEED = 26;

export function createRun(random = Math.random) {
  return {
    phase: "run",
    random,
    time: 0,
    distance: 0,
    speed: START_SPEED,
    lane: 0,
    x: 0,
    lives: MAX_LIVES,
    nitro: 1,
    boost: 0,
    safe: 0,
    score: 0,
    got: [],
    items: [],
    nextRow: FIRST_ROW,
    nextId: 1,
  };
}

export function steer(run, direction) {
  if (run.phase !== "run") return;
  run.lane = Math.max(-1, Math.min(1, run.lane + Math.sign(direction)));
}

export function fireNitro(run) {
  if (run.phase !== "run" || run.nitro < 1 || run.boost > 0) return false;
  run.nitro -= 1;
  run.boost = BOOST_SECONDS;
  return true;
}

const cruise = (run) => Math.min(TOP_SPEED, START_SPEED + run.time * 0.3);

function shuffleLanes(random) {
  const lanes = [-1, 0, 1];
  for (let i = 2; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
  }
  return lanes;
}

// Every row leaves at least one lane open, and a pickup is always in an open lane.
function addRow(run) {
  const { random } = run;
  const [open, ...others] = shuffleLanes(random);
  const place = (kind, lane, label) => {
    run.items.push({ id: run.nextId, kind, label, lane, x: lane * LANE_WIDTH, at: run.nextRow });
    run.nextId += 1;
  };

  const blocked = random() < Math.min(0.75, 0.25 + run.time / 60) ? 2 : 1;
  others.slice(0, blocked).forEach((lane) => {
    const pick = Math.min(OBSTACLES.length - 1, Math.floor(random() * OBSTACLES.length));
    place(OBSTACLES[pick], lane);
  });

  const coming = run.items.filter(({ kind }) => kind === "skill").map(({ label }) => label);
  const skill = SKILLS.find((name) => !run.got.includes(name) && !coming.includes(name));
  const roll = random();
  if (roll < 0.52 && skill) place("skill", open, skill);
  else if (roll > 0.88) place("nitro", open);

  run.nextRow += Math.max(30, cruise(run) * 1.2);
}

/** Moves the game on by `seconds` and returns what happened. */
export function tick(run, seconds) {
  const events = [];
  if (run.phase !== "run") return events;
  // A slow frame must not carry the car straight through something.
  const dt = Math.max(0, Math.min(0.05, seconds));

  run.time += dt;
  run.boost = Math.max(0, run.boost - dt);
  run.safe = Math.max(0, run.safe - dt);
  const target = cruise(run) + (run.boost > 0 ? BOOST_SPEED : 0);
  run.speed += (target - run.speed) * (1 - Math.exp(-dt * 5));
  run.distance += run.speed * dt;

  const wish = run.lane * LANE_WIDTH;
  const reach = 17 * dt;
  run.x += Math.max(-reach, Math.min(reach, wish - run.x));

  while (run.nextRow < run.distance + SIGHT) addRow(run);

  run.items = run.items.filter((item) => {
    const gap = item.at - run.distance;
    if (gap < -4) return false;
    if (gap > 1.2 || gap < -2.4) return true;
    const off = Math.abs(run.x - item.x);

    if (item.kind === "skill" || item.kind === "nitro") {
      if (off > 2.2) return true;
      if (item.kind === "nitro") {
        run.nitro = Math.min(MAX_NITRO, run.nitro + 1);
        events.push({ type: "nitro" });
      } else {
        run.got.push(item.label);
        run.score += 100;
        events.push({ type: "skill", label: item.label });
      }
      return false;
    }

    if (item.hit || off > 1.9) return true;
    if (run.boost > 0) {
      run.score += 50;
      events.push({ type: "smash", kind: item.kind });
      return false;
    }
    if (run.safe > 0) return true;
    item.hit = true;
    run.lives -= 1;
    run.safe = 1.6;
    run.speed *= 0.45;
    events.push({ type: "crash", kind: item.kind });
    return true;
  });

  if (run.lives <= 0) {
    run.phase = "lost";
    events.push({ type: "lost" });
  } else if (run.got.length === SKILLS.length) {
    run.score += run.lives * 100;
    run.phase = "won";
    events.push({ type: "won" });
  }
  return events;
}
