import type { Mode } from "@/lib/bot/mind";
import type { Look } from "@/lib/bot/looks";

const LIME = "#c7ff4a";
const DEEP = "#6f9a26";
const GROUND = "#0a0a0b";
const INK = "#f4f4f0";

/** What the bot is doing right now. `beat` counts up a few times a second, so everything moves in steps. */
export type Moment = { mode: Mode; beat: number; dir: 1 | -1; lookX: number; lookY: number };

export type Drawing = {
  width: number;
  height: number;
  /** Space under the body for legs that are drawn with CSS. */
  legs: number;
  /** Grows out of the headline's cursor. The others walk in from the side. */
  leaps: boolean;
  /** Prepares a canvas and returns the function that draws one moment. Left out when CSS does the drawing. */
  start?: (canvas: HTMLCanvasElement) => (moment: Moment) => void;
};

const isMoving = (mode: Mode) => mode === "walk" || mode === "run" || mode === "leave";
const isFast = (mode: Mode) => mode === "run" || mode === "leave";
const isBlinking = (beat: number) => beat % 41 === 0;

/** Sizes the canvas for sharp screens and hands back something to draw on, in page pixels. */
function prepare(canvas: HTMLCanvasElement, width: number, height: number) {
  const sharpness = Math.max(1, Math.ceil(window.devicePixelRatio));
  canvas.width = width * sharpness;
  canvas.height = height * sharpness;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const pen = canvas.getContext("2d")!;
  pen.setTransform(sharpness, 0, 0, sharpness, 0, 0);
  return pen;
}

/* ── Cat. Drawn as text, one character for each pixel, facing left. ── */
const PIXEL = 3;
const CAT = { across: 19, down: 15 };
const CAT_BODY = [
  ".#......#..........",
  ".##....##..........",
  ".########..........",
  "##########.........",
  "##########.........",
  "##########.........",
  "#####d####.........",
  ".#########.........",
  "..#############....",
  "..##############...",
  "..##############...",
  "..##############...",
];
const CAT_LEGS = {
  still: ["..##.##....##.##...", "..##.##....##.##..."],
  walking: [
    ["..##..##..##..##...", ".##....##.##...##.."],
    ["...##.##...####....", "...##.##....##....."],
  ],
};
const CAT_TAIL = [
  [".................##", "..................#", "..................#", ".................##", "................##."],
  ["................##.", ".................##", "..................#", ".................##", "................##."],
];
const CAT_EYES = [2, 7];

function startCat(canvas: HTMLCanvasElement) {
  const pen = prepare(canvas, CAT.across * PIXEL, CAT.down * PIXEL);
  const box = (x: number, y: number, w: number, h: number, colour: string) => {
    pen.fillStyle = colour;
    pen.fillRect(x * PIXEL, y * PIXEL, w * PIXEL, h * PIXEL);
  };
  const rows = (picture: string[], top: number) =>
    picture.forEach((row, y) => [...row].forEach((cell, x) => cell !== "." && box(x, y + top, 1, 1, cell === "d" ? DEEP : LIME)));

  return ({ mode, beat, dir, lookX, lookY }: Moment) => {
    pen.clearRect(0, 0, CAT.across * PIXEL, CAT.down * PIXEL);
    pen.save();
    if (dir > 0) {
      pen.translate(CAT.across * PIXEL, 0);
      pen.scale(-1, 1);
    }
    const asleep = mode === "sleep";
    const top = asleep ? 2 : 1;
    const stride = CAT_LEGS.walking[(beat >> (isFast(mode) ? 0 : 1)) % 2];
    rows(isMoving(mode) ? stride : mode === "hop" ? CAT_LEGS.walking[0] : CAT_LEGS.still, 13);
    rows(CAT_TAIL[asleep ? 0 : (beat >> 2) % 2], 5);
    rows(CAT_BODY, top);
    for (const eye of CAT_EYES) {
      if (mode === "hop") [-1, 0, 1].forEach((i) => box(eye + i, top + (i ? 5 : 4), 1, 1, GROUND));
      else if (asleep) box(eye, top + 5, 2, 1, GROUND);
      else box(eye - lookX * dir, top + 4 + (isBlinking(beat) ? 1 : lookY), 1, isBlinking(beat) ? 1 : 2, GROUND);
    }
    pen.restore();
  };
}

/* ── Glitch. Made of the letters that change behind it. ── */
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ0123456789$#%&*+=<>/{}";
const GREENS = [LIME, LIME, LIME, "#96cf32", "#e4ffa3"];
const CELL = { across: 7, down: 6, width: 7, height: 10 };
const pickOne = <T,>(from: ArrayLike<T>): T => from[Math.floor(Math.random() * from.length)];
const newCell = () => ({ letter: pickOne(LETTERS), colour: pickOne(GREENS) });

function startGlitch(canvas: HTMLCanvasElement) {
  const width = CELL.across * CELL.width;
  const height = CELL.down * CELL.height;
  const pen = prepare(canvas, width, height);
  const cells = Array.from({ length: CELL.across * CELL.down }, newCell);
  const font = getComputedStyle(canvas).fontFamily;
  let seen = -1;

  return ({ mode, beat, lookX, lookY }: Moment) => {
    const asleep = mode === "sleep";
    if (beat !== seen) {
      seen = beat;
      const changes = asleep ? 0 : mode === "hop" ? 20 : 3;
      for (let i = 0; i < changes; i++) cells[Math.floor(Math.random() * cells.length)] = newCell();
    }
    pen.clearRect(0, 0, width, height);
    // Solid behind, so the letters of the background do not show through its own.
    pen.fillStyle = GROUND;
    pen.fillRect(0, 0, width, height - CELL.height);
    pen.font = `700 11px ${font}`;
    pen.textBaseline = "top";
    pen.globalAlpha = asleep ? 0.6 : 1;
    cells.forEach(({ letter, colour }, i) => {
      const x = i % CELL.across;
      const y = Math.floor(i / CELL.across);
      const leg = y === CELL.down - 1;
      if (leg && x !== 1 && x !== 5) return;
      if (y === 0 && (x === 0 || x === CELL.across - 1)) return;
      const lifted = leg && isMoving(mode) && (x === 1) === ((beat >> (isFast(mode) ? 0 : 1)) % 2 === 0);
      pen.fillStyle = colour;
      pen.fillText(letter, x * CELL.width, y * CELL.height - (lifted ? 3 : 0));
    });
    pen.globalAlpha = 1;
    for (const eye of [10, 30]) {
      const x = eye + lookX * 3;
      const y = 14 + lookY * 2;
      pen.fillStyle = GROUND;
      pen.fillRect(x - 2, y - 2, 13, 16);
      pen.fillStyle = INK;
      if (asleep || isBlinking(beat)) pen.fillRect(x, y + 8, 9, 2);
      else if (mode === "hop") {
        pen.fillRect(x, y + 6, 3, 3);
        pen.fillRect(x + 3, y + 3, 3, 3);
        pen.fillRect(x + 6, y + 6, 3, 3);
      } else pen.fillRect(x, y, 9, 12);
    }
  };
}

export const DRAWINGS: Record<Look, Drawing> = {
  glitch: { width: CELL.across * CELL.width, height: CELL.down * CELL.height, legs: 0, leaps: false, start: startGlitch },
  cat: { width: CAT.across * PIXEL, height: CAT.down * PIXEL, legs: 0, leaps: false, start: startCat },
  cursor: { width: 25, height: 37, legs: 6, leaps: true },
};
