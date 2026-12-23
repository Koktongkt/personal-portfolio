import { describe, expect, it } from "vitest";
import { call, enter, goHome, grab, hopHeight, leave, nod, poke, release, SLEEP_AFTER, step, stir, wakeUp, type Bot, type Mode, type World } from "./mind";

const steady: World = { min: 40, max: 1000, roomy: true, headline: true, random: () => 0.5 };
/** A repeatable kind of random, so a long life can be replayed. */
const lively = (seed = 7): World => ({ ...steady, random: () => (seed = (seed * 16807) % 2147483647) / 2147483647 });
const onBar: Bot = { ...wakeUp(steady), mode: "idle", act: "none", x: 500, left: 1000, stay: 30_000 };
const inHeadline: Bot = { ...wakeUp(steady), mode: "perch", act: "none", left: 1000, stay: 10_000 };

const live = (bot: Bot, ms: number, world = steady, awake = false) => {
  let now = bot;
  const modes = new Set<Mode>();
  const acts = new Set<string>();
  for (let gone = 0; gone < ms; gone += 16) {
    now = step(awake ? stir(now) : now, 16, world);
    modes.add(now.mode);
    acts.add(now.act);
  }
  return { bot: now, modes, acts };
};

describe("living in two places", () => {
  it("wakes in the headline and stays a while", () => {
    expect(live(wakeUp(steady), 3000).bot.mode).toBe("perch");
  });

  it("comes down and goes back up by itself, again and again", () => {
    const { modes, acts } = live(wakeUp(lively()), 300_000, lively(), true);
    for (const mode of ["perch", "down", "idle", "walk", "up"]) expect(modes).toContain(mode);
    for (const act of ["look", "wink", "stretch", "dance", "sit"]) expect(acts).toContain(act);
  });

  it("does not come and go at fixed times", () => {
    const firstTrip = (seed: number) => {
      const world = lively(seed);
      let bot = wakeUp(world);
      let ms = 0;
      while (bot.mode !== "down") bot = step(stir(bot), (ms += 16) && 16, world);
      return ms;
    };
    expect(new Set([3, 99, 4242].map(firstTrip)).size).toBe(3);
  });

  it("stays in the headline when there is no room below, and climbs back when the room goes", () => {
    const cramped = { ...lively(), roomy: false };
    expect([...live(inHeadline, 90_000, cramped, true).modes]).toEqual(["perch"]);
    expect(live(onBar, 1500, cramped).bot.mode).toBe("perch");
  });

  it("stays on the page while it is out", () => {
    const world = { ...lively(), max: 300 };
    let bot = { ...onBar, x: 900 };
    for (let i = 0; i < 6000; i++) {
      bot = step(stir(bot), 16, world);
      expect(bot.x).toBeGreaterThanOrEqual(40);
      expect(bot.x).toBeLessThanOrEqual(300);
    }
  });

  it("sleeps when nothing happens, in either place, and wakes when something does", () => {
    for (const place of [onBar, inHeadline]) {
      const { bot } = live({ ...place, stay: 1e9 }, SLEEP_AFTER + 20_000);
      expect(bot.act).toBe("sleep");
      expect(stir(bot)).toMatchObject({ mode: place.mode, act: "none", quiet: 0 });
    }
  });
});

describe("on pages without the headline", () => {
  const elsewhere = { ...lively(), headline: false };

  it("walks in from either side", () => {
    const sides = new Set([0.1, 0.9].map((side) => {
      const bot = enter(wakeUp(steady), { ...steady, headline: false, random: () => side });
      expect(bot.mode).toBe("walk");
      return bot.dir;
    }));
    expect(sides.size).toBe(2);
  });

  it("stays on the prompt for good", () => {
    const { bot, modes } = live(enter(wakeUp(steady), elsewhere), 200_000, elsewhere, true);
    for (const mode of ["up", "perch", "gone"]) expect(modes).not.toContain(mode);
    expect(bot.x).toBeGreaterThanOrEqual(40);
    expect(bot.x).toBeLessThanOrEqual(1000);
    expect(goHome(onBar, elsewhere).mode).toBe("idle");
  });

  it("can still be picked up and dropped", () => {
    const dropped = release(grab(onBar), { home: false, x: 600, lift: 60, vx: 0, vy: 0 }, elsewhere);
    expect(live(dropped, 1500, elsewhere).bot.mode).toBe("idle");
  });
});

describe("being held", () => {
  it("waits in the hand, then goes back into the headline when let go there", () => {
    const held = live(grab(onBar), 5000).bot;
    expect(held.mode).toBe("held");
    const back = release(held, { home: true, x: 700, lift: 300, vx: 0, vy: 0 }, steady);
    expect(back.mode).toBe("up");
    const settled = live(back, 1200).bot;
    expect(settled).toMatchObject({ mode: "perch", act: "proud" });
    // Put there on purpose, so it stays longer than it would by itself.
    expect(settled.stay).toBeGreaterThan(25_000);
  });

  it("falls to the prompt when let go anywhere else", () => {
    const low = live(release(grab(onBar), { home: false, x: 600, lift: 60, vx: 0, vy: 0 }, steady), 1500);
    expect(low.bot).toMatchObject({ mode: "idle", lift: 0, x: 600 });
    expect(low.acts).toContain("land");
    expect(live(release(grab(onBar), { home: false, x: 600, lift: 600, vx: 0, vy: 0 }, steady), 2500).acts).toContain("dizzy");
  });

  it("can be thrown, and bounces off the sides", () => {
    const thrown = live(release(grab(onBar), { home: false, x: 900, lift: 300, vx: 1.5, vy: -0.5 }, steady), 4000).bot;
    expect(thrown.lift).toBe(0);
    expect(thrown.x).toBeLessThanOrEqual(1000);
    expect(release(grab(onBar), { home: false, x: 1, lift: 1, vx: 50, vy: -50 }, steady).vx).toBeLessThanOrEqual(2);
  });

  it("goes home when let go with no room below", () => {
    expect(release(grab(inHeadline), { home: false, x: 600, lift: 60, vx: 0, vy: 0 }, { ...steady, roomy: false }).mode).toBe("up");
  });
});

describe("being played with", () => {
  it("hops when poked below, and bounces in the headline", () => {
    expect(poke(onBar, steady).mode).toBe("hop");
    expect(poke(inHeadline, steady)).toMatchObject({ mode: "perch", act: "bounce" });
  });

  it("dashes off, or plays dead, after three pokes in a row", () => {
    const thrice = (bot: Bot) => poke(poke(poke(bot, steady), steady), steady);
    expect(thrice(onBar)).toMatchObject({ mode: "run", target: 1000 });
    expect(thrice(inHeadline)).toMatchObject({ mode: "perch", act: "pretend" });
  });

  it("nods along to typing, but not in the middle of something", () => {
    expect(nod(onBar).act).toBe("nod");
    expect(nod({ ...onBar, act: "dance" }).act).toBe("dance");
    expect(nod({ ...onBar, mode: "walk" }).act).toBe("none");
  });
});

describe("being told", () => {
  it("comes down from the headline, or over from where it is", () => {
    expect(call(inHeadline, 100, steady).mode).toBe("down");
    let bot = call(onBar, 100, steady);
    expect(bot).toMatchObject({ mode: "run", dir: -1 });
    while (bot.mode === "run") bot = step(bot, 16, steady);
    expect(bot).toMatchObject({ mode: "hop", x: 100 });
  });

  it("goes home when asked", () => {
    expect(goHome(onBar, steady).mode).toBe("up");
    expect(goHome(inHeadline, steady).mode).toBe("perch");
  });

  it("runs off by the nearest edge when sent away, and is back in either place later", () => {
    const gone = live(leave({ ...onBar, x: 900 }, steady), 4000).bot;
    expect(gone.mode).toBe("gone");
    expect(enter(gone, { ...steady, random: () => 0.1 }).mode).toBe("perch");
    const strolling = enter(gone, { ...steady, random: () => 0.9 });
    expect(strolling.mode).toBe("walk");
    expect(live(strolling, 6000).bot.x).toBeLessThanOrEqual(1000);
    expect(enter(gone, { ...steady, roomy: false, random: () => 0.9 }).mode).toBe("perch");
  });
});

it("hops up and lands again", () => {
  const hop = poke(onBar, steady);
  expect(hopHeight(onBar)).toBe(0);
  expect(hopHeight({ ...hop, left: hop.left / 2 })).toBeGreaterThan(15);
  expect(hopHeight({ ...hop, left: 0 })).toBe(0);
});
