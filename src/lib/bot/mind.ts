/** How the bot behaves. Plain numbers in and out, so it can be tested without a page. Times are in milliseconds, distances in pixels. */

/**
 * Where it is and what moves it. `perch` is its place in the headline. `idle`, `walk`, `run` and `hop` happen on the prompt.
 * `down` and `up` are the leaps between the two.
 */
export type Mode = "waking" | "perch" | "down" | "idle" | "walk" | "run" | "hop" | "up" | "held" | "fall" | "leave" | "gone";

/** Small things it does without going anywhere. */
export type Act = "none" | "look" | "wink" | "stretch" | "bounce" | "dance" | "sit" | "peek" | "pretend" | "nod" | "proud" | "land" | "dizzy" | "sleep";

export type Bot = {
  mode: Mode;
  act: Act;
  /** Time left in this rest, act, hop or leap. */
  left: number;
  /** Time until it thinks about moving between the headline and the prompt. */
  stay: number;
  x: number;
  /** Height above the prompt while falling. */
  lift: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  target: number;
  /** Time since the visitor did anything. */
  quiet: number;
  /** Pokes in a row. Forgotten after a rest. */
  pokes: number;
};

export type World = {
  min: number;
  max: number;
  /** False when it should stay in the headline, because there is no space on the prompt. */
  roomy: boolean;
  /** Whether this page has the headline to go back to. Without it, the bot simply stays on the prompt. */
  headline: boolean;
  random: () => number;
};

export type Drop = { home: boolean; x: number; lift: number; vx: number; vy: number };

export const SLEEP_AFTER = 25_000;
export const WAKING_MS = 1500;
export const LEAP_MS = 760;
export const SETTLE_MS = 240;
const HOP_MS = 460;
const HOP_HEIGHT = 22;
const WALK_SPEED = 0.05;
const RUN_SPEED = 0.42;
const GRAVITY = 0.0032;
const BOUNCE = 0.36;
const FASTEST_THROW = 1.5;
/** A landing this fast makes it dizzy. */
const HARD_LANDING = 1.45;
const OUTSIDE = 80;

const ACT_MS: Record<Exclude<Act, "none" | "sleep">, number> = {
  look: 1800, wink: 700, stretch: 1000, bounce: 520, dance: 2400, sit: 3600, peek: 1500,
  pretend: 3200, nod: 140, proud: 1100, land: 420, dizzy: 1900,
};
const HEADLINE_ACTS = ["look", "look", "wink", "stretch", "bounce", "peek", "pretend"] as const;
const PROMPT_ACTS = ["look", "wink", "stretch", "dance", "sit", "peek"] as const;

const within = (x: number, { min, max }: World) => Math.max(min, Math.min(Math.max(min, max), x));
const towards = (from: number, to: number): 1 | -1 => (to < from ? -1 : 1);
const between = ({ random }: World, least: number, most: number) => least + random() * (most - least);
const pickOne = <T,>({ random }: World, from: readonly T[]): T => from[Math.min(from.length - 1, Math.floor(random() * from.length))];

const headlineStay = (world: World) => between(world, 9_000, 28_000);
const promptStay = (world: World) => between(world, 15_000, 45_000);
const act = (bot: Bot, name: keyof typeof ACT_MS): Bot => ({ ...bot, act: name, left: ACT_MS[name] });
const rest = (bot: Bot, world: World): Bot => ({ ...bot, act: "none", left: between(world, 1200, 4200), pokes: 0 });
const head = (bot: Bot, mode: "walk" | "run" | "leave", target: number): Bot => ({ ...bot, mode, act: "none", target, dir: towards(bot.x, target) });
const leap = (bot: Bot, mode: "down" | "up", ms = LEAP_MS): Bot => ({ ...bot, mode, act: "none", left: ms, lift: 0, pokes: 0 });

export const wakeUp = (world: World): Bot => ({
  mode: "waking", act: "none", left: WAKING_MS, stay: between(world, 5_000, 12_000),
  x: 0, lift: 0, vx: 0, vy: 0, dir: 1, target: 0, quiet: 0, pokes: 0,
});

/** A short stroll, usually on the way it is already facing, and turning back at the edges. */
function stroll(bot: Bot, world: World): Bot {
  const far = between(world, 80, 320);
  const dir = world.random() < 0.65 ? bot.dir : -bot.dir;
  const ahead = bot.x + dir * far;
  return head(bot, "walk", within(ahead < world.min || ahead > world.max ? bot.x - dir * far : ahead, world));
}

function linger(bot: Bot, world: World): Bot {
  if (bot.act === "sleep") return bot;
  if (bot.left > 0) return bot;
  if (bot.act !== "none") return { ...rest(bot, world), pokes: bot.act === "bounce" ? bot.pokes : 0 };
  if (bot.quiet > SLEEP_AFTER) return { ...bot, act: "sleep", pokes: 0 };
  if (bot.mode === "perch") return bot.stay <= 0 && world.roomy ? leap(bot, "down") : act(bot, pickOne(world, HEADLINE_ACTS));
  if (bot.stay <= 0 && world.headline) return leap(bot, "up");
  return world.random() < 0.45 ? act(bot, pickOne(world, PROMPT_ACTS)) : stroll({ ...bot, pokes: 0 }, world);
}

function fall(bot: Bot, dt: number, world: World): Bot {
  const vy = bot.vy + GRAVITY * dt;
  const ahead = bot.x + bot.vx * dt;
  const x = within(ahead, world);
  const vx = ahead === x ? bot.vx : -bot.vx * 0.5;
  const lift = bot.lift - vy * dt;
  if (lift > 0) return { ...bot, x, vx, vy, lift };
  const dazed = bot.act === "dizzy" || vy > HARD_LANDING;
  if (vy > 0.45) return { ...bot, x, vx: vx * 0.5, vy: -vy * BOUNCE, lift: 0, act: dazed ? "dizzy" : bot.act };
  return act({ ...bot, mode: "idle", x, vx: 0, vy: 0, lift: 0 }, dazed ? "dizzy" : "land");
}

export function step(before: Bot, dt: number, world: World): Bot {
  if (before.mode === "gone") return before;
  const bot = { ...before, quiet: before.quiet + dt, left: before.left - dt };
  switch (bot.mode) {
    case "held":
      return { ...bot, quiet: 0 };
    case "fall":
      return fall(bot, dt, world);
    case "waking":
      return bot.left > 0 ? bot : rest({ ...bot, mode: "perch" }, world);
    case "down":
      return bot.left > 0 ? bot : act({ ...bot, mode: "idle", stay: promptStay(world) }, "land");
    case "up":
      return bot.left > 0 ? bot : act({ ...bot, mode: "perch", stay: Math.max(bot.stay, headlineStay(world)) }, "proud");
    case "perch":
      return linger({ ...bot, stay: bot.stay - dt }, world);
    case "idle":
      if (!world.roomy) return leap(bot, "up");
      return linger({ ...bot, x: within(bot.x, world), stay: bot.stay - dt }, world);
    case "hop":
      if (bot.left > 0) return { ...bot, x: within(bot.x, world) };
      return { ...rest({ ...bot, mode: "idle" }, world), pokes: bot.pokes, left: 1500 };
    default:
      return travel(bot, dt, world);
  }
}

function travel(bot: Bot, dt: number, world: World): Bot {
  if (bot.mode !== "leave" && !world.roomy) return leap(bot, "up");
  const target = bot.mode === "leave" ? bot.target : within(bot.target, world);
  const stride = dt * (bot.mode === "walk" ? WALK_SPEED : RUN_SPEED);
  const stay = bot.stay - dt;
  if (Math.abs(target - bot.x) > stride) {
    const x = bot.x + towards(bot.x, target) * stride;
    // Strolling in from outside is allowed. Otherwise a shrinking window takes the bot with it.
    return { ...bot, stay, target, x: bot.mode === "walk" && x > world.max && bot.dir === 1 ? within(x, world) : x };
  }
  if (bot.mode === "leave") return { ...bot, x: target, mode: "gone" };
  if (bot.mode === "run") return { ...bot, stay, x: target, mode: "hop", left: HOP_MS };
  return rest({ ...bot, stay, x: target, mode: "idle" }, world);
}

/** The visitor did something. */
export const stir = (bot: Bot): Bot => (bot.act === "sleep" ? { ...bot, act: "none", left: 1500, quiet: 0 } : { ...bot, quiet: 0 });

/** A hop. After three in a row it has had enough: it dashes off, or pretends to be an ordinary cursor. */
export function poke(bot: Bot, world: World): Bot {
  const pokes = bot.pokes + 1;
  const awake = { ...stir(bot), pokes };
  if (bot.mode === "perch") return pokes < 3 ? act(awake, "bounce") : { ...act(awake, "pretend"), pokes: 0 };
  if (bot.mode !== "idle" && bot.mode !== "walk" && bot.mode !== "run" && bot.mode !== "hop") return bot;
  if (pokes < 3) return { ...awake, mode: "hop", act: "none", left: HOP_MS };
  return { ...head(awake, "run", bot.x - world.min > world.max - bot.x ? world.min : world.max), pokes: 0 };
}

/** One small nod for each key typed. */
export function nod(bot: Bot): Bot {
  const awake = stir(bot);
  const free = (awake.mode === "idle" || awake.mode === "perch") && (awake.act === "none" || awake.act === "nod");
  return free ? act(awake, "nod") : awake;
}

export const grab = (bot: Bot): Bot => ({ ...bot, mode: "held", act: "none", quiet: 0, pokes: 0, vx: 0, vy: 0 });

const throwing = (speed: number) => Math.max(-FASTEST_THROW, Math.min(FASTEST_THROW, speed));

/** Let go: back into the headline if it is over its place there, otherwise it drops. */
export function release(bot: Bot, { home, x, lift, vx, vy }: Drop, world: World): Bot {
  if (home) return { ...leap(bot, "up", SETTLE_MS), stay: between(world, 30_000, 60_000) };
  if (!world.roomy) return leap(bot, "up");
  return { ...bot, mode: "fall", act: "none", x, lift: Math.max(0, lift), vx: throwing(vx), vy: throwing(vy), stay: promptStay(world) };
}

export function call(bot: Bot, x: number, world: World): Bot {
  const awake = stir(bot);
  if (bot.mode === "perch" || bot.mode === "waking") return world.roomy ? leap(awake, "down") : awake;
  if (bot.mode === "down" || bot.mode === "up" || bot.mode === "held" || bot.mode === "fall") return awake;
  return { ...head(awake, "run", within(x, world)), pokes: 0, stay: promptStay(world) };
}

export const goHome = (bot: Bot, { headline }: World): Bot =>
  headline && ["idle", "walk", "run", "hop"].includes(bot.mode) ? leap(stir(bot), "up") : stir(bot);

/** Another page opened while it was out. It carries on, and does not rush off to the headline. */
export const moveOn = (bot: Bot, world: World): Bot => ({ ...stir(bot), stay: promptStay(world) });

export const leave = (bot: Bot, { min, max }: World): Bot => head(bot, "leave", bot.x - min < max - bot.x ? -OUTSIDE : max + OUTSIDE);

/** Turning up on a page: already in the headline, if there is one, or strolling in from either side. */
export function enter(bot: Bot, world: World): Bot {
  const fresh = { ...bot, quiet: 0, pokes: 0, lift: 0 };
  if (world.headline && (!world.roomy || world.random() < 0.5)) return rest({ ...fresh, mode: "perch", stay: headlineStay(world) }, world);
  const left = world.random() < 0.5;
  const outside = { ...fresh, x: left ? -OUTSIDE : world.max + OUTSIDE };
  return { ...head(outside, "walk", within(left ? world.min + 60 : world.max - 60, world)), stay: promptStay(world) };
}

export function hopHeight({ mode, left }: Bot): number {
  if (mode !== "hop") return 0;
  const t = 1 - left / HOP_MS;
  return Math.max(0, 4 * HOP_HEIGHT * t * (1 - t));
}
