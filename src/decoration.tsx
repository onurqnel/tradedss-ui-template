import { useReducedMotion } from "motion/react";
import {
  Fragment,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { EncryptedText } from "@/components/ui/encrypted-text";
import { cn } from "@/lib/utils";

// The layout and the decoration every page shares: the page's column, the guide lines and their
// dots, the grid lines and the squares where lines meet, the tagline's type, and words that rise
// in one by one or flicker. A page builds from these and never from another page, so a mock page
// deletes cleanly. Their text holds no digit (`tests/screen.ts`).

// The page's column, shared by the menu's headers and the protected pages below them.
export const column = "mx-auto max-w-6xl px-4 sm:px-8";

// Cancels the menu sheet's pt-14 and pt-9 (`menu.tsx`), so a full-window page fills the window
// from its top, under the floating header, the footer a scroll down.
export const underHeader = "-mt-23";

// The colour every decorative part paints with `currentColor`.
export const decoration = "text-blue-300 dark:text-blue-100";

// a tagline's type, its size left to the page that sets it
export const taglineType =
  "font-light tracking-[0.2em] text-balance text-muted-foreground uppercase";
export const tagline = cn(taglineType, "text-xs md:text-sm");

// A section's sizes are px of the reference page, 2048 px wide: `--u` is one such px at the
// section's size, `--fs` a text's size in them. A text keeps a tenth of its size in rem, so
// browser zoom still enlarges it, and stays between 0.75rem and one and a half times its
// reference size. From lg a section's spacing is the grid's too: Tailwind's spacing step,
// 0.25rem, becomes 4.5 such px (a section's own padding reads them at the window's width).
export const gridSection =
  "@container [--u:calc(100cqw/2048)] lg:[--spacing:calc(4.5*var(--u))]";
export const fluidTypeFromLg =
  "lg:text-[length:clamp(0.75rem,var(--fs)*(0.1rem/18+0.9*var(--u)),var(--fs)*1.5rem/18)]";

// A column's text in a ruled grid: from lg each column's starts as far in from the line on its
// left as the other's.
export const inset = "px-4 sm:px-8 lg:pl-16";

// The box between the vertical guide lines, `--gutter` in from either side (`styles.css`): an
// SVG in it draws them on its edges, unclipped.
export const betweenGuides =
  "absolute inset-y-0 left-(--gutter) h-full w-[calc(100%-2*var(--gutter))] overflow-visible";

// A guide line, drawing itself in `delay` ms after the page opens.
export function GuideLine({
  x1,
  y1,
  x2,
  y2,
  delay,
}: {
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  delay: number;
}) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="currentColor"
      pathLength={1}
      strokeDasharray={1}
      className="animate-grid-draw stroke-border opacity-(--guide) motion-reduce:animate-none dark:stroke-current"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

// The two vertical guide lines, down a section.
export function Guides() {
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none -z-10", betweenGuides, decoration)}
    >
      {["0", "100%"].map((x, index) => (
        <GuideLine
          key={x}
          x1={x}
          y1="0"
          x2={x}
          y2="100%"
          delay={250 + index * 250}
        />
      ))}
    </svg>
  );
}

// The small square that marks where two lines meet.
export const square =
  "absolute size-0.5 animate-word-appear bg-current/30 motion-reduce:animate-none";

// A grid line's place in its box; each draws itself in as the guide lines do.
export const gridLine = {
  top: "inset-x-0 top-0 h-px origin-left animate-draw-x",
  bottom: "inset-x-0 bottom-0 h-px origin-left animate-draw-x",
  left: "inset-y-0 left-0 w-px origin-top animate-draw-y",
};

export function GridLine({ place, delay }: { place: string; delay: number }) {
  return (
    <span
      aria-hidden="true"
      className={cn("absolute bg-border motion-reduce:animate-none", place)}
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

// A word's rise, `word-appear`'s length in `styles.css`.
export const rise = 400;

// Words that rise in one by one: the first `start` ms after the page opens, each next `step`
// ms later. With `hold` they sink back the same way, last word first, `hold` ms after the last
// has risen.
export function Words({
  words,
  start,
  step,
  hold,
}: {
  words: ReactNode[];
  start: number;
  step: number;
  hold?: number;
}) {
  const sink = start + (words.length - 1) * step + rise + (hold ?? 0);
  return words.map((word, index) => (
    <Fragment key={index}>
      {index > 0 && " "}
      <span
        className={cn(
          "inline-block transition-[text-shadow] duration-300 hover:[text-shadow:0_0_16px_color-mix(in_oklab,var(--color-blue-400)_75%,transparent)] motion-reduce:animate-none",
          hold === undefined
            ? "animate-word-appear"
            : "animate-word-appear-sink",
        )}
        style={{
          animationDelay:
            hold === undefined
              ? `${start + index * step}ms`
              : `${start + index * step}ms, ${sink + (words.length - 1 - index) * step}ms`,
        }}
      >
        {word}
      </span>
    </Fragment>
  ));
}

// One clock for every flickering word, so all the words on the page scramble on the same tick,
// in one render, whenever each was mounted.
let flicker = 0;
const flickerers = new Set<() => void>();
let flickerTimer: ReturnType<typeof setInterval> | undefined;
function subscribeFlicker(listener: () => void) {
  flickerers.add(listener);
  flickerTimer ??= setInterval(() => {
    flicker += 1;
    for (const flickerer of flickerers) flickerer();
  }, 7000);
  return () => {
    flickerers.delete(listener);
    if (flickerers.size > 0) return;
    clearInterval(flickerTimer);
    flickerTimer = undefined;
  };
}
const stayStill = () => () => {};

// A word that scrambles now and then and decrypts back. Plain text until the first tick after
// it mounts, so the opening's words stay as they are.
export function Flickering({ word }: { word: string }) {
  const still = useReducedMotion();
  const round = useSyncExternalStore(
    still ? stayStill : subscribeFlicker,
    () => flicker,
  );
  const [mounted] = useState(round);
  return round === mounted ? (
    word
  ) : (
    <EncryptedText
      key={round}
      text={word}
      revealDelayMs={80}
      encryptedClassName={decoration}
    />
  );
}

// The guide lines across a full-window page, a fifth of the way down and up it, and the dots
// pulsing where the vertical ones cross them (0 the left line, 1 the right; cy, delay in ms).
const across = ["20%", "80%"];
export const crossings = [
  [0, "20%", 1500],
  [1, "20%", 1600],
  [0, "80%", 1700],
  [1, "80%", 1800],
] as const;
const corners = [
  "top-8 left-8",
  "top-8 right-8",
  "bottom-8 left-8",
  "bottom-8 right-8",
];
// the drifting dots (top, left)
const drifting = [
  ["25%", "15%"],
  ["60%", "85%"],
  ["40%", "10%"],
  ["75%", "90%"],
] as const;

// A full-window page's backdrop: the guide lines unless not `lined`, the lines across first,
// the dots, the corner squares and the drifting dots.
export function Decoration({
  lined = true,
  dots = crossings,
}: {
  lined?: boolean;
  dots?: readonly (readonly [0 | 1, string, number])[];
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", decoration)}
    >
      {lined && (
        <svg className="absolute inset-0 size-full">
          {across.map((y, index) => (
            <GuideLine
              key={y}
              x1="0"
              y1={y}
              x2="100%"
              y2={y}
              delay={250 + index * 250}
            />
          ))}
        </svg>
      )}
      <svg className={betweenGuides}>
        {lined &&
          ["0", "100%"].map((x, index) => (
            <GuideLine
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="100%"
              delay={750 + index * 250}
            />
          ))}
        {dots.map(([side, cy, delay]) => (
          <circle
            key={delay}
            cx={side === 0 ? "0" : "100%"}
            cy={cy}
            r={2}
            className="origin-center transform-fill animate-pulse-glow fill-current opacity-20 motion-reduce:animate-none"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </svg>
      {corners.map((place, index) => (
        <span
          key={place}
          className={cn(
            "absolute size-2 animate-word-appear bg-current/30 motion-reduce:animate-none",
            place,
          )}
          style={{ animationDelay: `${2000 + index * 100}ms` }}
        />
      ))}
      {drifting.map(([top, left], index) => (
        <span
          key={index}
          className="absolute size-1 animate-float rounded-full bg-current opacity-40 motion-reduce:animate-none"
          style={{ top, left, animationDelay: `${2500 + index * 250}ms` }}
        />
      ))}
    </div>
  );
}

// A click leaves a fading dot where it landed.
export function useRipple() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const dot = document.createElement("span");
      dot.className = cn(
        "pointer-events-none fixed size-1 -translate-1/2 rounded-full bg-current/60 animate-ripple",
        decoration,
      );
      dot.style.left = `${event.clientX}px`;
      dot.style.top = `${event.clientY}px`;
      dot.addEventListener("animationend", () => dot.remove());
      document.body.append(dot);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
}
