"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { createBot, type BotControl } from "./controller";
import "./CursorBot.css";

export type BotHandle = {
  /** Calls it over. Answers with the reason when it cannot come. */
  come: () => string | null;
  /** Sends it back into the headline. */
  climb: () => void;
  /** Turns it into an ordinary cursor again. */
  dismiss: () => void;
};

/**
 * The headline's cursor, come to life. Decoration for the pointer only: the `bot` commands do the same by keyboard.
 * It stays an ordinary cursor for people who ask for less motion.
 */
export default function CursorBot({ home, ref }: { home: boolean; ref: Ref<BotHandle> }) {
  const body = useRef<HTMLDivElement>(null);
  const control = useRef<BotControl | null>(null);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      control.current?.destroy();
      control.current = null;
    };
    const start = () => {
      stop();
      if (calm.matches || !body.current) return;
      control.current = createBot(body.current);
      control.current.visit(window.location.pathname === "/");
    };
    start();
    calm.addEventListener("change", start);
    return () => {
      calm.removeEventListener("change", start);
      stop();
    };
  }, []);

  useEffect(() => control.current?.visit(home), [home]);

  useImperativeHandle(ref, () => ({
    come: () => (control.current ? control.current.come() : "the bot rests while reduced motion is on"),
    climb: () => control.current?.climb(),
    dismiss: () => control.current?.dismiss(),
  }), []);

  return (
    <div ref={body} className="bot" aria-hidden="true" hidden>
      <div className="skin">
        <i className="eye" />
        <i className="eye" />
        <i className="leg" />
        <i className="leg" />
      </div>
    </div>
  );
}
