import { call, enter, hopHeight, leave, notice, poke, step, type Bot, type World } from "@/lib/bot/mind";
import { isLook, type Look } from "@/lib/bot/looks";
import { DRAWINGS } from "./drawings";

const OFF_KEY = "bot";
const LOOK_KEY = "bot-look";
const BEAT_MS = 110;
const WAKE_AFTER = 5000;
const RETURN_AFTER = 700;
const WAKING_MS = 1500;
const LEAP_MS = 760;
const LEAP_HEIGHT = 70;
/** Clear space above its head for a hop, so it never covers words or links. */
const HEADROOM = 23;

/*
 * cursor  not out yet: the block at the end of the headline is just a cursor
 * waking  it opens its eyes, still in the headline
 * down    it leaps to the prompt
 * out     it wanders along the prompt
 * up      it leaps back into the headline
 * away    it ran off by the edge
 * Only the cursor look wakes in the headline and leaps. The others come and go by the edge.
 */
type Phase = "cursor" | "waking" | "down" | "out" | "up" | "away";
type Spot = { x: number; y: number; scale: number };

/** Reads a remembered choice, or remembers a new one. */
const stored = (key: string, value?: string) => {
  try {
    if (value) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const chosenLook = (): Look => {
  const look = stored(LOOK_KEY);
  return isLook(look) ? look : "glitch";
};
export const chooseLook = (look: Look) => stored(LOOK_KEY, look);

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const prompt = () => document.querySelector(".prompt")!.getBoundingClientRect();

function hasRoom(needed: number): boolean {
  const last = document.getElementById("screen")?.lastElementChild;
  return Boolean(last) && last!.getBoundingClientRect().bottom + window.scrollY + needed <= prompt().top;
}

export type BotControl = ReturnType<typeof createBot>;

/** Moves one element around the page. It writes straight to the element, so React has nothing to redraw. */
export function createBot(element: HTMLElement, look: Look) {
  const root = document.documentElement;
  const { width, height, legs, leaps, start } = DRAWINGS[look];
  const canvas = element.querySelector("canvas")!;
  const paint = start?.(canvas);
  const roomy = () => hasRoom(height + legs + HEADROOM);
  element.dataset.look = look;
  element.style.width = `${width}px`;
  element.style.height = `${height}px`;
  let phase: Phase = "cursor";
  let bot: Bot = { x: 0, dir: 1, mode: "idle", left: 0, target: 0, quiet: 0, pokes: 0 };
  let home = false;
  /** Asked for before the home page was ready, so it comes out as soon as it is. */
  let wanted = false;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let from: Spot = { x: 0, y: 0, scale: 1 };
  let seen: { x: number; y: number } | null = null;
  let painted = "";
  let timer: ReturnType<typeof setTimeout> | undefined;

  const world = (): World => {
    const gutter = parseFloat(getComputedStyle(element.parentElement!).paddingLeft);
    return { min: gutter, max: root.clientWidth - gutter - width, random: Math.random };
  };

  /** Where the headline's cursor is, measured from the top left corner of the prompt. */
  const headline = (): Spot | null => {
    const block = document.querySelector(".hero .block")?.getBoundingClientRect();
    return block ? { x: block.left, y: prompt().top - block.bottom, scale: block.height / height } : null;
  };

  const place = ({ x, y, scale }: Spot) => {
    element.style.transform = `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px) scale(${scale.toFixed(3)})`;
  };

  const show = (next: Phase) => {
    phase = next;
    clock = 0;
    element.hidden = next === "cursor" || next === "away";
    element.dataset.phase = next;
    // Leaves a hollow cursor in the headline, the way a terminal does when its cursor is elsewhere.
    if (next === "cursor" || !leaps) delete root.dataset.bot;
    else root.dataset.bot = "out";
    cancelAnimationFrame(frame);
    last = 0;
    if (!element.hidden) frame = requestAnimationFrame(tick);
  };

  const draw = () => {
    const x = Math.round(bot.x / 2) * 2;
    place({ x, y: legs + hopHeight(bot), scale: 1 });
    element.dataset.mode = bot.mode;
  };

  /** Eyes follow the pointer, or face the way it is going. */
  const watch = () => {
    const box = element.getBoundingClientRect();
    const moving = phase === "out" && bot.mode !== "idle" && bot.mode !== "hop";
    const dx = moving ? bot.dir * 100 : seen ? seen.x - (box.left + box.width / 2) : bot.dir * 40;
    const dy = moving || !seen ? 0 : seen.y - (box.top + box.height / 3);
    const reach = Math.max(60, Math.hypot(dx, dy));
    if (paint) {
      const moment = { mode: bot.mode, beat: Math.floor(last / BEAT_MS), dir: bot.dir, lookX: Math.round((dx / reach) * 1.2), lookY: Math.round((dy / reach) * 0.8) };
      // Between beats nothing has changed, so there is nothing to draw.
      if (painted === (painted = JSON.stringify(moment))) return;
      paint(moment);
      return;
    }
    element.style.setProperty("--ex", `${Math.round((dx / reach) * 4)}px`);
    element.style.setProperty("--ey", `${Math.round((dy / reach) * 3)}px`);
  };

  function tick(now: number) {
    const dt = last ? Math.min(now - last, 50) : 16;
    last = now;
    clock += dt;
    if (phase === "out") {
      const before = bot;
      bot = step(bot, dt, world());
      if (bot.mode === "gone") return show("away");
      if (bot !== before) draw();
    } else {
      const spot = headline();
      if (!spot) return show("cursor");
      const floor = { x: from.x, y: legs, scale: 1 };
      if (phase === "waking") {
        place(spot);
        if (clock > WAKING_MS) {
          from = { ...spot, x: Math.max(world().min, Math.min(spot.x + 30, world().max)) };
          show("down");
          return;
        }
      } else {
        const t = Math.min(1, clock / LEAP_MS);
        const [a, b] = phase === "down" ? [spot, floor] : [floor, spot];
        place({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t * t) + 4 * LEAP_HEIGHT * t * (1 - t), scale: mix(a.scale, b.scale, t) });
        if (t === 1 && phase === "up") return show("cursor");
        if (t === 1) {
          bot = { x: from.x, dir: 1, mode: "idle", left: 1600, target: 0, quiet: 0, pokes: 0 };
          show("out");
          return;
        }
      }
    }
    watch();
    // Asleep it needs no drawing. Anything the visitor does wakes it.
    if (phase !== "out" || bot.mode !== "sleep") frame = requestAnimationFrame(tick);
  }

  const wake = (after: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!home || !roomy() || stored(OFF_KEY) === "off") return;
      if (phase === "cursor" && leaps) show("waking");
      else if (phase === "cursor" || phase === "away") {
        // The first time, it comes in from the right.
        if (phase === "cursor") bot = { ...bot, x: world().max + 80 };
        bot = enter(bot, world());
        show("out");
      }
    }, after);
  };

  const stir = () => {
    if (phase !== "out" || !home) return;
    const asleep = bot.mode === "sleep";
    bot = notice(bot);
    if (asleep) show("out");
  };

  const onPointer = (event: PointerEvent) => {
    seen = { x: event.clientX, y: event.clientY };
    stir();
  };

  /** While typing, it looks at the words. */
  const onType = () => {
    const box = document.getElementById("cmd")?.getBoundingClientRect();
    if (box) seen = { x: box.left + 40, y: box.top + box.height / 2 };
    stir();
  };

  const onPoke = (event: PointerEvent) => {
    // Keeps whatever was focused, such as the prompt.
    event.preventDefault();
    if (phase === "waking") clock = WAKING_MS;
    if (phase !== "out") return;
    const asleep = bot.mode === "sleep";
    bot = poke(bot, world());
    if (asleep) show("out");
  };

  const onResize = () => {
    if (!home || phase === "cursor" || phase === "away") return wake(WAKE_AFTER);
    if (!roomy()) show("cursor");
  };

  element.addEventListener("pointerdown", onPoke);
  window.addEventListener("pointermove", onPointer, { passive: true });
  window.addEventListener("pointerdown", onPointer, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("input", onType);

  return {
    /** The page changed. The bot lives on the home page only. */
    visit(atHome: boolean) {
      home = atHome;
      clearTimeout(timer);
      if (atHome) {
        if (phase === "out") bot = enter(bot, world());
        else wake(wanted || phase === "away" ? RETURN_AFTER : WAKE_AFTER);
        wanted = false;
      } else if (phase === "out") {
        bot = leave(bot, world());
        show("out");
      } else if (phase !== "away") show("cursor");
    },
    /** Asked for by name. Answers with the reason when it cannot come. */
    come(): string | null {
      stored(OFF_KEY, "on");
      wanted = phase !== "out";
      if (home && !roomy()) return "the bot needs a taller window";
      if (phase === "out") {
        const input = document.getElementById("cmd")!.getBoundingClientRect();
        bot = call(bot, input.left, world());
        show("out");
      } else if (home) wake(0);
      return null;
    },
    /** Back into the headline, until it is asked for again. */
    dismiss() {
      stored(OFF_KEY, "off");
      clearTimeout(timer);
      if (phase === "out" && home && !leaps) {
        bot = leave(bot, world());
        show("out");
      } else if (phase === "out" && home && headline()) {
        from = { x: bot.x, y: legs, scale: 1 };
        show("up");
      } else if (phase !== "up") show("cursor");
    },
    destroy() {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("input", onType);
      element.removeEventListener("pointerdown", onPoke);
      element.hidden = true;
      delete root.dataset.bot;
    },
  };
}
