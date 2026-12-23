import { call, enter, goHome, grab, hopHeight, leave, LEAP_MS, moveOn, nod, poke, release, SETTLE_MS, step, stir, wakeUp, type Bot, type World } from "@/lib/bot/mind";

const OFF_KEY = "bot";
const WAKE_AFTER = 4000;
const RETURN_AFTER = 700;
/** The size of the bot on the prompt. In the headline it grows to the size of the cursor there. */
const WIDTH = 25;
const HEIGHT = 37;
const LEGS = 6;
/** Clear space it needs above the prompt to come down on the home page, so it never walks over words or links there. */
const ROOM = HEIGHT + LEGS + 23;
/** Clear space it needs to stand up on the other pages. */
const STANDING = HEIGHT + LEGS + 4;
/** How much of it shows over the prompt when words are right behind it: just the eyes. */
const PEEKING = 21;
const LEAP_HEIGHT = 70;
/** Moving the pointer this far turns a click into a drag. */
const DRAG_FROM = 6;
const IN_HEADLINE = ["waking", "perch"];

/** A place in the window. `y` is the bottom of its body. */
type Spot = { x: number; y: number; scale: number };
type Point = { x: number; y: number };
/** `floor` and `base` are the top and bottom of the prompt. `words` is where the last of the text ends. */
type Page = { frame: DOMRect; floor: number; base: number; words: number; slot: Spot | null };

/** Reads the remembered choice, or remembers a new one. */
const stored = (value?: "on" | "off") => {
  try {
    if (value) localStorage.setItem(OFF_KEY, value);
    return localStorage.getItem(OFF_KEY);
  } catch {
    return null;
  }
};

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));

export type BotControl = ReturnType<typeof createBot>;

/** Moves one element around the page. It writes straight to the element, so React has nothing to redraw. */
export function createBot(element: HTMLElement) {
  const root = document.documentElement;
  const frame = element.parentElement!;
  const prompt = frame.querySelector<HTMLElement>(".prompt")!;

  /** Off, or not up yet: the block in the headline is an ordinary cursor. */
  let bot: Bot | null = null;
  let home = false;
  /** Asked for before it was out, so it does not keep the visitor waiting. */
  let wanted = false;
  /** Asked to go back into the headline from another page. */
  let homeward = false;
  /** How far it is ducking behind the prompt right now. */
  let duck = 0;
  let last = 0;
  let request = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let spot: Spot = { x: 0, y: 0, scale: 1 };
  /** Where a leap back to the headline began. */
  let from: Spot = spot;
  let leapMs = LEAP_MS;
  let pointer: Point | null = null;
  let press: { at: Point; id: number } | null = null;
  let trail: Array<Point & { time: number }> = [];
  let tilt = 0;
  let turnedOff = false;

  const measure = (): Page => {
    const box = frame.getBoundingClientRect();
    const bar = prompt.getBoundingClientRect();
    const block = document.querySelector(".hero .block")?.getBoundingClientRect();
    return {
      frame: box,
      floor: bar.top,
      base: bar.bottom,
      words: document.getElementById("screen")?.lastElementChild?.getBoundingClientRect().bottom ?? 0,
      slot: block ? { x: block.left, y: block.bottom, scale: block.height / HEIGHT } : null,
    };
  };

  const world = ({ frame: box, floor, words, slot } = measure()): World => {
    const gutter = parseFloat(getComputedStyle(prompt).paddingLeft);
    return {
      min: gutter,
      max: box.width - gutter - WIDTH,
      // Measured from the top of the page, so scrolling the home page does not make room.
      roomy: !slot || words - box.top + ROOM <= floor,
      headline: Boolean(slot),
      random: Math.random,
    };
  };

  /** Over its place in the headline, or close enough. */
  const isHome = ({ slot }: Page) => {
    if (!slot || !pointer) return false;
    const height = slot.scale * HEIGHT;
    const middle = { x: slot.x + (slot.scale * WIDTH) / 2, y: slot.y - height / 2 };
    return Math.hypot(pointer.x - middle.x, pointer.y - middle.y) < Math.max(64, height);
  };

  /** Hollow while it is out, the way a terminal shows a cursor that is elsewhere. Lit when it can be dropped there. */
  const mark = (page: Page) => {
    const place = !bot || bot.mode === "gone" ? "" : IN_HEADLINE.includes(bot.mode) ? "in" : bot.mode === "held" && isHome(page) ? "near" : "out";
    if (place) root.dataset.bot = place;
    else delete root.dataset.bot;
  };

  const hide = () => {
    cancelAnimationFrame(request);
    element.hidden = true;
    press = null;
    delete root.dataset.held;
  };

  const run = () => {
    cancelAnimationFrame(request);
    last = 0;
    element.hidden = false;
    request = requestAnimationFrame(tick);
  };

  const retire = () => {
    bot = null;
    hide();
    delete root.dataset.bot;
  };

  /** Where it should be drawn right now. */
  const locate = (now: Bot, page: Page, dt: number): Spot | null => {
    const { floor, slot } = page;
    const ground = floor - LEGS;
    const ease = Math.min(1, dt / 55);
    switch (now.mode) {
      case "waking":
      case "perch":
        return slot;
      case "down": {
        if (!slot) return null;
        const t = 1 - Math.max(0, now.left) / LEAP_MS;
        return { x: mix(slot.x, now.x, t), y: mix(slot.y, ground, t * t) - 4 * LEAP_HEIGHT * t * (1 - t), scale: mix(slot.scale, 1, t) };
      }
      case "up": {
        if (!slot) return null;
        const t = 1 - Math.max(0, now.left) / leapMs;
        const arc = leapMs === LEAP_MS ? LEAP_HEIGHT : 0;
        return { x: mix(from.x, slot.x, t), y: mix(from.y, slot.y, 1 - (1 - t) ** 2) - 4 * arc * t * (1 - t), scale: mix(from.scale, slot.scale, t) };
      }
      case "held": {
        if (!pointer) return spot;
        const scale = mix(spot.scale, slot && isHome(page) ? slot.scale : 1.25, ease);
        return {
          x: mix(spot.x, pointer.x - (WIDTH * scale) / 2, ease * 1.6 > 1 ? 1 : ease * 1.6),
          // Held by the top of its head, so the legs can dangle.
          y: mix(spot.y, pointer.y + HEIGHT * scale * 0.72, ease * 1.6 > 1 ? 1 : ease * 1.6),
          scale,
        };
      }
      default:
        return { x: now.x, y: ground + duck - now.lift - hopHeight(now), scale: mix(spot.scale, 1, ease) };
    }
  };

  /** Words right behind it: it hides behind the prompt and looks over the edge. */
  const depth = ({ floor, words, slot }: Page) => (!slot && words + STANDING > floor ? HEIGHT + LEGS - PEEKING : 0);

  const draw = (now: Bot, dt: number, page: Page) => {
    duck = now.mode === "held" ? 0 : mix(duck, depth(page), Math.min(1, dt / 70));
    if (Math.abs(duck - depth(page)) < 0.5) duck = depth(page);
    const next = locate(now, page, dt);
    if (!next) return false;
    if (now.mode === "held") tilt = mix(tilt, limit(((next.x - spot.x) / dt) * 26, 32), 0.2);
    else if (now.mode === "fall") tilt = limit(now.vx * 30, 40);
    else tilt = 0;
    spot = next;
    // In the headline it is part of the page and scrolls with it. Everywhere else it belongs to the prompt, which stays put.
    const inPage = IN_HEADLINE.includes(now.mode);
    const [x, y] = inPage ? [spot.x - page.frame.left, spot.y - HEIGHT - page.frame.top] : [spot.x, spot.y - page.base];
    element.dataset.place = inPage ? "page" : "prompt";
    element.toggleAttribute("data-ducked", duck > 4);
    element.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${spot.scale.toFixed(3)})`;
    element.style.setProperty("--scale", spot.scale.toFixed(2));
    element.style.setProperty("--tilt", `${Math.round(tilt)}deg`);
    element.dataset.mode = now.mode;
    element.dataset.act = now.act;
    watch(now);
    mark(page);
    return true;
  };

  /** Eyes follow the pointer, unless it is busy with something else. */
  const watch = (now: Bot) => {
    let x = now.dir * 1.5;
    let y = 0;
    if (now.mode === "walk" || now.mode === "run" || now.mode === "leave") x = now.dir * 4;
    else if (now.mode === "fall") y = 3;
    else if (now.act === "look") x = now.left > 1200 ? -4 : now.left > 600 ? 4 : 0;
    else if (now.act === "peek") [x, y] = [0, 4];
    else if (pointer && now.mode !== "held") {
      const dx = pointer.x - spot.x - (WIDTH * spot.scale) / 2;
      const dy = pointer.y - spot.y + HEIGHT * spot.scale * 0.65;
      const reach = Math.max(60, Math.hypot(dx, dy));
      [x, y] = [(dx / reach) * 4, (dy / reach) * 3];
    }
    element.style.setProperty("--ex", `${Math.round(x)}px`);
    element.style.setProperty("--ey", `${Math.round(y)}px`);
  };

  const tick = (time: number) => {
    if (!bot) return;
    const dt = last ? Math.min(time - last, 50) : 16;
    last = time;
    const page = measure();
    const before = bot.mode;
    bot = step(bot, dt, world(page));
    if (bot.mode === "gone") return retire();
    if (bot.mode !== before) changed(page);
    if (!draw(bot, dt, page)) return retire();
    if (turnedOff && bot.mode === "perch") return retire();
    // Asleep it needs no drawing. Anything the visitor does wakes it.
    if (bot.act !== "sleep" || duck !== depth(page)) request = requestAnimationFrame(tick);
  };

  /** Remembers where a leap starts and ends. */
  const changed = (page: Page) => {
    if (!bot) return;
    if (bot.mode === "down" && page.slot) {
      const { min, max } = world(page);
      bot = { ...bot, x: Math.max(min, Math.min(page.slot.x + 30, max)), dir: 1 };
    }
    if (bot.mode === "up") {
      from = spot;
      leapMs = bot.left > SETTLE_MS ? LEAP_MS : SETTLE_MS;
    }
  };

  /** Applies something the visitor did, and starts drawing again if it was asleep. */
  const react = (change: (now: Bot) => Bot) => {
    if (!bot || bot.mode === "gone") return;
    const asleep = bot.act === "sleep";
    const before = bot.mode;
    bot = change(bot);
    if (bot.mode !== before) changed(measure());
    if (asleep && bot.act !== "sleep") run();
  };

  const wake = (after: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (stored() === "off" || (bot && bot.mode !== "gone")) return;
      const here = world();
      // Its first time on the home page it wakes up in the headline. Anywhere else it comes in from the side.
      bot = here.headline && !bot ? wakeUp(here) : enter(bot ?? wakeUp(here), here);
      duck = depth(measure());
      turnedOff = false;
      spot = { ...spot, scale: 1 };
      run();
      if (wanted) react((now) => call(now, world().min, world()));
      wanted = false;
    }, after);
  };

  const drop = () => {
    delete root.dataset.held;
    press = null;
    if (bot?.mode !== "held") return;
    const page = measure();
    const [first, end] = [trail[0], trail[trail.length - 1]];
    const time = first && end ? Math.max(16, end.time - first.time) : 16;
    const still = !end || performance.now() - end.time > 90;
    react((now) =>
      release(now, {
        home: isHome(page),
        x: spot.x,
        lift: page.floor - LEGS - spot.y,
        vx: still ? 0 : (end.x - first.x) / time,
        vy: still ? 0 : (end.y - first.y) / time,
      }, world(page)),
    );
  };

  const onDown = (event: PointerEvent) => {
    // Keeps whatever was focused, such as the prompt, and stops text from being selected during a drag.
    event.preventDefault();
    if (!bot || event.button !== 0) return;
    press = { at: { x: event.clientX, y: event.clientY }, id: event.pointerId };
    trail = [];
    element.setPointerCapture(event.pointerId);
  };

  const onMove = (event: PointerEvent) => {
    pointer = { x: event.clientX, y: event.clientY };
    if (press?.id === event.pointerId) {
      const time = performance.now();
      trail = [...trail.filter((point) => time - point.time < 90), { ...pointer, time }];
      if (bot && bot.mode !== "held" && Math.hypot(pointer.x - press.at.x, pointer.y - press.at.y) > DRAG_FROM && bot.mode !== "leave") {
        root.dataset.held = "";
        react(grab);
      }
    }
    react(stir);
  };

  const onUp = (event: PointerEvent) => {
    if (press?.id !== event.pointerId) return;
    if (bot?.mode === "held") return drop();
    press = null;
    react((now) => poke(now, world()));
  };

  /** While typing, it looks at the words and nods along. */
  const onType = () => {
    const box = document.getElementById("cmd")?.getBoundingClientRect();
    if (box) pointer = { x: box.left + 40, y: box.top + box.height / 2 };
    react(nod);
  };

  /** Asleep it is not being drawn, so it has to be told when the page moves or changes size. */
  const onShift = () => {
    if (bot?.act === "sleep") run();
  };

  element.addEventListener("pointerdown", onDown);
  element.addEventListener("pointerup", onUp);
  element.addEventListener("pointercancel", drop);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("resize", onShift);
  window.addEventListener("scroll", onShift, { passive: true });
  document.addEventListener("input", onType);

  return {
    /** The page changed. If it is out, it comes along. */
    visit(atHome: boolean) {
      home = atHome;
      const climbing = homeward;
      homeward = false;
      clearTimeout(timer);
      if (!bot || bot.mode === "gone") return wake(wanted || bot ? RETURN_AFTER : WAKE_AFTER);
      if (!atHome && IN_HEADLINE.includes(bot.mode)) {
        // The headline went with the page, and the bot with it. It turns up from the side in a moment.
        bot = { ...bot, mode: "gone", act: "none" };
        hide();
        return wake(RETURN_AFTER);
      }
      const page = measure();
      if (!page.slot && (bot.mode === "down" || bot.mode === "up")) {
        bot = release(bot, { home: false, x: spot.x, lift: page.floor - LEGS - spot.y, vx: 0, vy: 0 }, world(page));
      } else if (!IN_HEADLINE.includes(bot.mode)) bot = climbing ? goHome(bot, world(page)) : moveOn(bot, world(page));
      if (bot.mode === "up") changed(page);
      run();
    },
    /** Asked for by name: down from the headline, or over from wherever it is. Answers with the reason when it cannot come. */
    come(): string | null {
      stored("on");
      turnedOff = false;
      const here = world();
      if (bot && bot.mode !== "gone") {
        if (here.roomy) react((now) => call(now, document.getElementById("cmd")!.getBoundingClientRect().left, here));
      } else {
        wanted = here.roomy;
        wake(0);
      }
      return here.roomy ? null : "the bot needs a taller window to come down";
    },
    /** Back up into the headline, once the home page is open. */
    climb() {
      if (home) react((now) => goHome(now, world()));
      else homeward = true;
    },
    /** An ordinary cursor again, until it is asked for. */
    dismiss() {
      stored("off");
      clearTimeout(timer);
      turnedOff = true;
      if (!bot || bot.mode === "gone" || IN_HEADLINE.includes(bot.mode)) retire();
      else if (home) react((now) => goHome(now, world()));
      else react((now) => leave({ ...now, act: "none" }, world()));
    },
    destroy() {
      clearTimeout(timer);
      retire();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onShift);
      window.removeEventListener("scroll", onShift);
      document.removeEventListener("input", onType);
      element.removeEventListener("pointerdown", onDown);
      element.removeEventListener("pointerup", onUp);
      element.removeEventListener("pointercancel", drop);
    },
  };
}
