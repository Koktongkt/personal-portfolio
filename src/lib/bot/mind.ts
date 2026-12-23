/** How the bot behaves. Plain numbers in and out, so it can be tested without a page. Times are in milliseconds, distances in pixels. */
export type Mode = "idle" | "walk" | "run" | "hop" | "sleep" | "leave" | "gone";

export type Bot = {
  x: number;
  dir: 1 | -1;
  mode: Mode;
  /** Time left in a rest or a hop. */
  left: number;
  target: number;
  /** Time since the visitor did anything. */
  quiet: number;
  /** Pokes in a row. Forgotten after a rest. */
  pokes: number;
};

export type World = { min: number; max: number; random: () => number };

export const SLEEP_AFTER = 25_000;
const HOP_MS = 460;
const HOP_HEIGHT = 22;
const WALK_SPEED = 0.05;
const RUN_SPEED = 0.42;
const OUTSIDE = 80;

const within = (x: number, { min, max }: World) => Math.max(min, Math.min(Math.max(min, max), x));
const towards = (from: number, to: number): 1 | -1 => (to < from ? -1 : 1);
const rest = (bot: Bot, { random }: World): Bot => ({ ...bot, mode: "idle", left: 2500 + random() * 4500, pokes: 0 });
const head = (bot: Bot, mode: "walk" | "run" | "leave", target: number): Bot => ({ ...bot, mode, target, dir: towards(bot.x, target) });

/** A short stroll, usually on the way it is already facing, and turning back at the edges. */
function stroll(bot: Bot, world: World): Bot {
  const far = 80 + world.random() * 240;
  const dir = world.random() < 0.65 ? bot.dir : -bot.dir;
  const ahead = bot.x + dir * far;
  return head(bot, "walk", within(ahead < world.min || ahead > world.max ? bot.x - dir * far : ahead, world));
}

export function step(before: Bot, dt: number, world: World): Bot {
  const bot = { ...before, quiet: before.quiet + dt };
  if (bot.mode === "gone") return before;
  if (bot.mode === "sleep") return { ...bot, x: within(bot.x, world) };

  if (bot.mode === "idle" || bot.mode === "hop") {
    const waiting = { ...bot, x: within(bot.x, world), left: bot.left - dt };
    if (waiting.left > 0) return waiting;
    if (bot.mode === "hop") return { ...rest(waiting, world), pokes: bot.pokes, left: 1500 };
    return bot.quiet > SLEEP_AFTER ? { ...waiting, mode: "sleep", pokes: 0 } : stroll({ ...waiting, pokes: 0 }, world);
  }

  const target = bot.mode === "leave" ? bot.target : within(bot.target, world);
  const stride = dt * (bot.mode === "walk" ? WALK_SPEED : RUN_SPEED);
  if (Math.abs(target - bot.x) > stride) {
    const x = bot.x + towards(bot.x, target) * stride;
    // Coming in from outside is allowed. Otherwise a shrinking window takes the bot with it.
    return { ...bot, target, x: bot.mode === "walk" && x > world.max && bot.dir === 1 ? within(x, world) : x };
  }
  if (bot.mode === "leave") return { ...bot, x: target, mode: "gone" };
  if (bot.mode === "run") return { ...bot, x: target, mode: "hop", left: HOP_MS };
  return rest({ ...bot, x: target }, world);
}

/** The visitor did something. */
export const notice = (bot: Bot): Bot => (bot.mode === "sleep" ? { ...bot, mode: "idle", left: 1800, quiet: 0 } : { ...bot, quiet: 0 });

/** A hop, or a dash to the far side when it has had enough. */
export function poke(bot: Bot, world: World): Bot {
  if (bot.mode === "leave" || bot.mode === "gone") return bot;
  const pokes = bot.pokes + 1;
  const awake = { ...bot, quiet: 0, pokes };
  if (pokes < 3) return { ...awake, mode: "hop", left: HOP_MS };
  return { ...head(awake, "run", bot.x - world.min > world.max - bot.x ? world.min : world.max), pokes: 0 };
}

export const call = (bot: Bot, x: number, world: World): Bot => head({ ...bot, quiet: 0, pokes: 0 }, "run", within(x, world));

export const leave = (bot: Bot, { min, max }: World): Bot => head(bot, "leave", bot.x - min < max - bot.x ? -OUTSIDE : max + OUTSIDE);

/** Strolls back in from the edge it left by. */
export const enter = (bot: Bot, world: World): Bot =>
  head({ ...bot, quiet: 0, pokes: 0 }, "walk", bot.x < world.min ? within(world.min + 60, world) : within(world.max - 60, world));

export function hopHeight({ mode, left }: Bot): number {
  if (mode !== "hop") return 0;
  const t = 1 - left / HOP_MS;
  return Math.max(0, 4 * HOP_HEIGHT * t * (1 - t));
}
