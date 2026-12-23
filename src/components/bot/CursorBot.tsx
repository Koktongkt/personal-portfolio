"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { isLook, type Look } from "@/lib/bot/looks";
import { chooseLook, chosenLook, createBot, type BotControl } from "./controller";
import "./CursorBot.css";

export type BotHandle = {
  /** Asked for by name, perhaps with another look. Answers with the reason when it cannot come. */
  come: (look?: Look) => string | null;
  /** Sends it back into the headline. */
  dismiss: () => void;
};

/**
 * A small companion that wanders along the prompt. Decoration for the pointer only: the `bot` command does the same by keyboard.
 * It stays away for people who ask for less motion.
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
      control.current = createBot(body.current, chosenLook());
      control.current.visit(window.location.pathname === "/");
    };
    // A link such as /?bot=cat shows one look straight away.
    const asked = new URLSearchParams(window.location.search).get("bot");
    if (isLook(asked)) chooseLook(asked);
    start();
    if (isLook(asked)) control.current?.come();
    calm.addEventListener("change", start);
    return () => {
      calm.removeEventListener("change", start);
      stop();
    };
  }, []);

  useEffect(() => control.current?.visit(home), [home]);

  useImperativeHandle(ref, () => ({
    come: (look) => {
      if (!control.current || !body.current) return "the bot rests while reduced motion is on";
      if (look && look !== chosenLook()) {
        chooseLook(look);
        control.current.destroy();
        control.current = createBot(body.current, look);
        control.current.visit(window.location.pathname === "/");
      }
      return control.current.come();
    },
    dismiss: () => control.current?.dismiss(),
  }), []);

  return (
    <div ref={body} className="bot" aria-hidden="true" hidden>
      <canvas />
      <i className="eye" />
      <i className="eye" />
      <i className="leg" />
      <i className="leg" />
    </div>
  );
}
