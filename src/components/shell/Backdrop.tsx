"use client";

import dynamic from "next/dynamic";

const LetterGlitch = dynamic(() => import("@/components/letter-glitch/LetterGlitch"), { ssr: false });

const COLORS = ["#4f6f1c", "#96cf32", "#c7ff4a"];

/** The faint field of letters. It stays put while pages change, and leaves plain black where it cannot be drawn. */
export default function Backdrop({ dim }: { dim: boolean }) {
  return (
    <div className={dim ? "backdrop dim" : "backdrop"} aria-hidden="true">
      <LetterGlitch
        glitchColors={COLORS}
        baseColor="#9a9aa2"
        backgroundColor="#0a0a0b"
        baseOpacity={0.17}
        glitchAmount={0.3}
        speed={0.6}
        flow={0.6}
        cursorRadius={190}
        fontSize={16}
        spacing={0.6}
      />
    </div>
  );
}
