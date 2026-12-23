import { call, enter, hopHeight, leave, notice, poke, step, type Bot, type World } from "@/lib/bot/mind";

const OFF_KEY = "bot";
const WAKE_AFTER = 5000;
const RETURN_AFTER = 700;
const WAKING_MS = 1500;
const LEAP_MS = 760;
const LEAP_HEIGHT = 70;
const LEGS = 6;
/** Clear space the bot needs above the prompt, so it never covers words or links. */
const ROOM = 66;

/*
 * cursor  the block at the end of the headline is just a cursor
 * waking  it opens its eyes, still in the headline
 * down    it leaps to the prompt
 * out     it wanders along the prompt
 * up      it leaps back into the headline
 * away    it ran off when another page opened
 */
type Phase = "cursor" | "waking" | "down" | "out" | "up" | "away";
type Spot = { x: number; y: number; scale: number };

const stored = (value?: "on" | "off") => {
  try {
    if (value) localStorage.setItem(OFF_KEY, value);
    return localStorage.getItem(OFF_KEY);
  } catch {
    return null;
  }
};

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const prompt = () => document.querySelector(".prompt")!.getBoundingClientRect();

function hasRoom(): boolean {
  const last = document.getElementById("screen")?.lastElementChild;
  return Boolean(last) && last!.getBoundingClientRect().bottom + window.scrollY + ROOM <= prompt().top;
}

export type BotControl = ReturnType<typeof createBot>;

/** Moves one element around the page. It writes straight to the element, so React has nothing to redraw. */
export function createBot(element: HTMLElement) {
  const root = document.documentElement;
  element.hidden = false;
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  element.hidden = true;
  let phase: Phase = "cursor";
  let bot: Bot = { x: 0, dir: 1, mode: "idle", left: 0, target: 0, quiet: 0, pokes: 0 };
  let home = false;
  /** Asked for from another page, so it comes out as soon as the home page opens. */
  let wanted = false;
  let clock = 0;
  let last = 0;
  let frame = 0;
  let from: Spot = { x: 0, y: 0, scale: 1 };
  let look: { x: number; y: number } | null = null;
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
    if (next === "cursor") delete root.dataset.bot;
    else root.dataset.bot = "out";
    cancelAnimationFrame(frame);
    last = 0;
    if (!element.hidden) frame = requestAnimationFrame(tick);
  };

  const draw = () => {
    const x = Math.round(bot.x / 2) * 2;
    place({ x, y: LEGS + hopHeight(bot), scale: 1 });
    element.dataset.mode = bot.mode;
  };

  /** Eyes follow the pointer, or face the way it is going. */
  const watch = () => {
    const box = element.getBoundingClientRect();
    const moving = phase === "out" && bot.mode !== "idle" && bot.mode !== "hop";
    const dx = moving ? bot.dir * 100 : look ? look.x - (box.left + box.width / 2) : bot.dir * 40;
    const dy = moving || !look ? 0 : look.y - (box.top + box.height / 3);
    const reach = Math.max(60, Math.hypot(dx, dy));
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
      const floor = { x: from.x, y: LEGS, scale: 1 };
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
      if (!home || !hasRoom() || stored() === "off") return;
      if (phase === "cursor") show("waking");
      if (phase === "away") {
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
    look = { x: event.clientX, y: event.clientY };
    stir();
  };

  /** While typing, it looks at the words. */
  const onType = () => {
    const box = document.getElementById("cmd")?.getBoundingClientRect();
    if (box) look = { x: box.left + 40, y: box.top + box.height / 2 };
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
    if (!hasRoom()) show("cursor");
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
      stored("on");
      wanted = !home;
      if (home && !hasRoom()) return "the bot needs a taller window";
      if (phase === "out") {
        const input = document.getElementById("cmd")!.getBoundingClientRect();
        bot = call(bot, input.left, world());
        show("out");
      } else if (home) wake(0);
      return null;
    },
    /** Back into the headline, until it is asked for again. */
    dismiss() {
      stored("off");
      clearTimeout(timer);
      if (phase === "out" && home && headline()) {
        from = { x: bot.x, y: LEGS, scale: 1 };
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
