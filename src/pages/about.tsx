import { crossings, Decoration, rise, useRipple, Words } from "../decoration";
import { Chat } from "./chat";

// The About page: no background of its own, so the fixed Aurora shows through as behind the
// hero. It shows the hero's dots but not its lines, "Ask about us" rises and sinks, and then the
// chat rises in. It fills the window, as the hero does.

// The hero's dots, the lower two further down, where the question box sits once asked
// (`chat.tsx`).
const aboutCrossings = [
  ...crossings.slice(0, 2),
  [0, "90%", 1700],
  [1, "90%", 1800],
] as const;

// "Ask about us" rises, holds and sinks back; `startedGone` (the text's `data-gone`) is when it
// is all gone, in ms after the page opens, for the chat to rise in from.
const started = {
  words: "Ask about us".split(" "),
  start: 500,
  step: 75,
  hold: 1500,
};
const startedGone =
  started.start +
  2 * (started.words.length - 1) * started.step +
  2 * rise +
  started.hold;

export function About() {
  useRipple();
  return (
    <main lang="en" className="relative h-svh">
      <Decoration lined={false} dots={aboutCrossings} />
      <p
        aria-hidden="true"
        data-gone={startedGone}
        className="absolute inset-x-0 top-1/2 -translate-y-full px-8 pb-6 text-center text-2xl leading-tight font-extralight tracking-tight motion-reduce:hidden md:text-4xl lg:text-5xl"
      >
        <Words {...started} />
      </p>
      <Chat start={startedGone} />
    </main>
  );
}
