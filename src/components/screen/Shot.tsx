"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Picture } from "@/lib/content/types";

/** Autoplay is a courtesy: not for people who ask for less motion or less data. */
const mayAutoplay = () =>
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

/** Moving quickly through a list should not fetch every video on the way. */
const SETTLE_MS = 250;

/** A project's picture. Its video, if there is one, loads and plays only while it is on screen. */
export default function Shot({ picture, preview = false }: { picture: Picture; preview?: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const stopped = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    stopped.current = !mayAutoplay();
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) player.pause();
      else if (!stopped.current) player.play().catch(() => {});
    }, { threshold: 0.25 });
    const settle = setTimeout(() => watcher.observe(player), preview ? SETTLE_MS : 0);
    return () => {
      clearTimeout(settle);
      watcher.disconnect();
    };
  }, [preview]);

  const toggle = () => {
    const player = video.current;
    if (!player) return;
    stopped.current = !player.paused;
    if (player.paused) player.play().catch(() => {});
    else player.pause();
  };

  return (
    <div className="shot">
      <Image src={`/pictures/${picture.file}`} alt={picture.text} fill sizes={preview ? "480px" : "(max-width: 760px) 100vw, 50vw"} preload={!preview} />
      {picture.video && (
        <>
          <video
            ref={video}
            className={started ? "started" : undefined}
            src={`/pictures/${picture.video}`}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            tabIndex={-1}
            onPlaying={() => {
              setPlaying(true);
              setStarted(true);
            }}
            onPause={() => setPlaying(false)}
          />
          <button type="button" className="playback" onClick={toggle} aria-label={playing ? "Pause the video" : "Play the video"}>
            {playing ? "pause" : "play"}
          </button>
        </>
      )}
    </div>
  );
}
