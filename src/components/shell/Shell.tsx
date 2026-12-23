"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { backFrom, commandFor, complete, promptPath, run } from "@/lib/terminal/commands";
import type { Tree } from "@/lib/terminal/tree";
import CursorBot, { type BotHandle } from "@/components/bot/CursorBot";
import Backdrop from "./Backdrop";
import RunLink from "./RunLink";

const TYPING_STEPS = 10;
const STEP_MS = 20;
const PAUSE_MS = 70;
const NAV = ["work", "journal", "contact"];

type ShellState = {
  here: string;
  /** Where `cd ..` leads from this page. */
  back: string;
  /** Types the matching command into the prompt, then goes there. */
  go: (href: string) => void;
  /** The list on screen, so the prompt's arrow keys can move through it. */
  setList: (hrefs: string[] | null) => void;
  picked: string | null;
  pick: (href: string) => void;
  move: (by: number) => string | null;
};

const ShellContext = createContext<ShellState | null>(null);

export function useShell(): ShellState {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell needs to be inside Shell");
  return shell;
}

const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Shell({ tree, children }: { tree: Tree; children: ReactNode }) {
  const router = useRouter();
  const here = usePathname();
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [arrival, setArrival] = useState<{ at: string; from: string } | null>(null);
  const [list, setList] = useState<string[] | null>(null);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [reprint, setReprint] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const firstPage = useRef(true);
  const bot = useRef<BotHandle>(null);

  const cameFrom = arrival?.at === here ? arrival.from : null;
  const back = backFrom(tree, here, cameFrom);
  const picked = list ? (picks[here] && list.includes(picks[here]) ? picks[here] : list[0]) : null;

  const leave = useCallback(
    (href: string) => {
      setValue("");
      setError("");
      if (href === here) {
        setReprint((count) => count + 1);
        return;
      }
      setArrival({ at: href, from: here });
      router.push(href);
    },
    [here, router],
  );

  const go = useCallback(
    (href: string) => {
      clearTimeout(timer.current);
      if (href === here || prefersStill()) return leave(href);
      const text = commandFor(tree, here, href, cameFrom);
      const stride = Math.ceil(text.length / TYPING_STEPS);
      let typed = 0;
      const step = () => {
        typed = Math.min(text.length, typed + stride);
        setError("");
        setValue(text.slice(0, typed));
        timer.current = setTimeout(typed < text.length ? step : () => leave(href), typed < text.length ? STEP_MS : PAUSE_MS);
      };
      step();
    },
    [cameFrom, here, leave, tree],
  );

  const pick = useCallback((href: string) => setPicks((all) => (all[here] === href ? all : { ...all, [here]: href })), [here]);

  const move = useCallback(
    (by: number) => {
      if (!list || !picked) return null;
      const next = list[(list.indexOf(picked) + by + list.length) % list.length];
      pick(next);
      // Long lists run past the screen, so the page follows the selection.
      document.querySelector(`.row[href="${next}"]`)?.scrollIntoView({ block: "nearest" });
      return next;
    },
    [list, pick, picked],
  );

  useEffect(() => () => clearTimeout(timer.current), []);

  /* After moving, start reading at the new page, unless the visitor is typing. The background ripples as it prints. */
  useEffect(() => {
    if (firstPage.current) {
      firstPage.current = false;
      return;
    }
    if (document.activeElement?.id !== "cmd") document.getElementById("screen")?.focus({ preventScroll: true });
    const at = { clientX: innerWidth * 0.68, clientY: innerHeight * 0.45 };
    window.dispatchEvent(new PointerEvent("pointerdown", at));
    window.dispatchEvent(new PointerEvent("pointerup", at));
  }, [here, reprint]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    clearTimeout(timer.current);
    if (!value.trim()) {
      if (picked) go(picked);
      return;
    }
    const result = run(tree, here, cameFrom, value);
    if (!result) return;
    if ("go" in result) return leave(result.go);
    setValue("");
    if ("error" in result) return setError(result.error);
    if (result.bot === "off") bot.current?.dismiss();
    else if (result.bot === "home" && here === "/") bot.current?.climb();
    else {
      const refusal = bot.current?.come();
      if (refusal) return setError(refusal);
      if (here !== "/") leave("/");
    }
    setError("");
  };

  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!value && list && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault();
      move(event.key === "ArrowUp" ? -1 : 1);
    }
    if (event.key === "Tab" && value && !event.shiftKey) {
      const match = complete(tree, here, value);
      if (match) {
        event.preventDefault();
        setValue(match);
      }
    }
  };

  const shell = useMemo(() => ({ here, back, go, setList, picked, pick, move }), [here, back, go, picked, pick, move]);
  const section = NAV.find((name) => here === `/${name}` || here.startsWith(`/${name}/`));

  return (
    <ShellContext value={shell}>
      <Backdrop dim={here !== "/"} />
      <div className="frame">
        <header className="top">
          <RunLink href="/" className="mark" aria-label="KT, home">
            KT<span>.</span>
          </RunLink>
          <nav aria-label="Main">
            {NAV.map((name) => (
              <RunLink key={name} href={`/${name}`} className="cmd" aria-current={section === name ? "page" : undefined}>
                {name}
              </RunLink>
            ))}
          </nav>
        </header>
        <main id="screen" tabIndex={-1} key={reprint}>
          {children}
        </main>
        <form className="prompt" onSubmit={submit}>
          <label htmlFor="cmd">
            {promptPath(tree, here)} $<span className="unseen">Type a command, such as help</span>
          </label>
          <input
            id="cmd"
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="type help"
            value={value}
            onChange={(event) => {
              clearTimeout(timer.current);
              setValue(event.target.value);
              setError("");
            }}
            onKeyDown={onKey}
          />
          <span role="status" className="problem">
            {error}
          </span>
          <span className="keys" aria-hidden="true">
            {list ? "↑↓ choose   enter open   tab complete" : here === "/" ? "tab complete" : "cd .. back   tab complete"}
          </span>
        </form>
        <CursorBot home={here === "/"} ref={bot} />
      </div>
    </ShellContext>
  );
}
