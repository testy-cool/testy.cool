"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollArea, ScrollBar } from "@repo/shadverse/components/scroll-area";
import type { View } from "@/lib/statuslines";

const FONT = '"Status Lines", "Status Lines Symbols", monospace';

/** The agent's input box. Claude Code draws its status line below it, and Pi draws a widget above it. */
function Input({ prompt }: { prompt: string }) {
  return (
    <div className="border-y border-[#4a4a4f] whitespace-pre text-[#c8c8c8]">
      {prompt}
      <span className="bg-[#c8c8c8]"> </span>
    </div>
  );
}

interface TerminalProps {
  /** Read aloud in place of the drawing. */
  label: string;
  view: View;
  /** The folder of the dancer's pictures. Only Geddan has one. */
  dancer?: string;
}

// The props are only what is drawn, so the code of a look is not sent twice.
export function Terminal({ label, view, dancer }: TerminalProps) {
  const box = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (view.frames.length < 2 || still.matches || !box.current) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry?.isIntersecting)
        timer = setInterval(
          () => setFrame((n) => (n + 1) % view.frames.length),
          view.interval,
        );
    });
    seen.observe(box.current);
    return () => {
      seen.disconnect();
      clearInterval(timer);
    };
  }, [view]);

  const lines = (
    <div className="whitespace-pre">
      {(view.frames[frame] ?? []).map((row, i) => (
        <div key={i}>
          {(view.rows[row] ?? []).map(([text, color, bold, background], j) => (
            <span
              key={j}
              style={{
                color,
                fontWeight: bold ? 700 : undefined,
                background: background ?? undefined,
              }}
            >
              {text}
            </span>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <ScrollArea className="w-full bg-[#0d0d0f]">
      <div
        ref={box}
        role="img"
        aria-label={label}
        className="w-max min-w-full p-3"
        style={{
          fontFamily: FONT,
          fontSize: 14,
          lineHeight: "18px",
          fontVariantLigatures: "none",
          color: "#c8c8c8",
        }}
      >
        {dancer ? (
          <>
            <div className="mb-2 flex items-center gap-[3ch]">
              <picture>
                <source
                  media="(prefers-reduced-motion: reduce)"
                  srcSet={`${dancer}/dancer.png`}
                />
                <img
                  src={`${dancer}/dancer.webp`}
                  alt=""
                  className="size-[7.5em] max-w-none"
                />
              </picture>
              {lines}
            </div>
            <Input prompt="" />
          </>
        ) : (
          <>
            <Input prompt="❯ " />
            <div className="mt-1">{lines}</div>
          </>
        )}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
