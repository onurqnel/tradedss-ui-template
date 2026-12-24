import { cn } from "@/lib/utils";

import {
  Decoration,
  decoration,
  Flickering,
  tagline,
  taglineType,
  useRipple,
  Words,
} from "../decoration";

// The Home page's hero, a window tall, its copy a placeholder. It is English, so its capitals are
// English ("APPLICATION", not "APPLİCATİON"), and its text holds no digit (`tests/screen.ts`).

// The Sign in link's frame: a cross on each of its corners, and two lines above it and two below
// that end where the crosses do, the inner ones on its edges. All of it stays inside the frame's
// box (`tests/screen.ts`). Two boxes' top and bottom borders, not four px-high boxes: on a scaled
// screen a px-high box at a fractional place spreads over two device pixels, so the four lines
// differed in width.
const frameLines = ["inset-y-0", "inset-y-2"];
const frameCrosses = [
  "top-0 left-0",
  "top-0 right-0",
  "bottom-0 left-0",
  "bottom-0 right-0",
];

const fluidType =
  "text-[length:clamp(0.75rem,var(--fs)*(0.1rem/18+0.9*var(--u)),var(--fs)*1.5rem/18)]";
// the hero's spacing, on each of its parts but its decoration
const heroSpacing = "[--spacing:calc(4.5*var(--u))]";

export function Hero() {
  useRipple();
  return (
    // A window tall at every size. Its type and spacing are px of the reference, 1037 of them to
    // its height as in the reference, but never more than 1.12 times the reference's share of
    // the width between the guide lines (1228.8 of its 2048 px): the most at which the
    // headline's two lines still fit between them. That width is three fifths of the window's,
    // on a phone the window's less the two 1rem gutters (`--gutter`).
    <main
      lang="en"
      className="relative h-svh @container-size [--u:min(100cqh/1037,1.12*100cqw/2048)] max-sm:[--u:min(100cqh/1037,1.12*(100cqw-2rem)/1228.8)]"
    >
      <Decoration />

      {/* the title ends on the first guide line, a fifth of the way down; it keeps the tagline's
          size, which the About page's chat writes in */}
      <p
        className={cn(
          tagline,
          heroSpacing,
          "absolute inset-x-(--gutter) bottom-[80%] px-2 pb-3 text-center font-semibold",
        )}
      >
        <Words
          start={0}
          step={100}
          words={"Sieve Application Template".split(" ").map((word) => (
            <Flickering key={word} word={word} />
          ))}
        />
      </p>
      {/* the headline starts as far below the first guide line as in the reference */}
      <div
        className={cn(
          heroSpacing,
          "absolute inset-x-(--gutter) top-[25.7%] flex flex-col items-center px-2 text-center [@container(width<=500px)]:bottom-[20%]",
        )}
      >
        {/* each part keeps at least its share of the window's height in the reference, its
            space below included (196 and 186 of 1037 px), so on a window taller than the
            reference's shape the parts spread down the cell as there. On a window 500 px wide
            or less the parts and the closing tagline fill the cell down to the last guide line,
            the space between them shared out in the reference's rhythm: one share under the
            headline, two under the subline and the buttons, one under the tagline. */}
        <h1
          className={cn(
            fluidType,
            "flex grow-3 flex-col leading-tight font-extralight tracking-tight text-balance [--fs:67.5]",
          )}
        >
          <span className="block min-h-[calc(195.75/1037*100cqh)] grow pb-6 [@container(width<=500px)]:min-h-0">
            <Words
              start={800}
              step={75}
              words={"A headline that says what the product does".split(" ")}
            />
          </span>
          <span
            className={cn(
              fluidType,
              "block min-h-[calc(185.625/1037*100cqh)] grow-2 pb-12 leading-relaxed font-thin text-muted-foreground [--fs:40.5] [@container(width<=500px)]:min-h-0",
            )}
          >
            {/* a shorter step than the headline's: each sentence has risen before the next
                part starts */}
            <Words
              start={1400}
              step={50}
              words={"One sentence on who it is for.".split(" ")}
            />
            <br />
            <Words
              start={1850}
              step={50}
              words={"One sentence on what it shows.".split(" ")}
            />
          </span>
        </h1>
        <div
          className="flex grow-2 animate-word-appear flex-wrap content-start items-center justify-center gap-2 motion-reduce:animate-none"
          style={{ animationDelay: "2500ms" }}
        >
          <div className="relative p-2">
            <div
              aria-hidden="true"
              // on the light ground grey like the guide lines; the dark ground keeps the decoration
              className={cn(
                "pointer-events-none absolute inset-0",
                decoration,
                "text-border",
              )}
            >
              {frameLines.map((place) => (
                <span
                  key={place}
                  className={cn(
                    "absolute inset-x-0 border-y border-current/(--guide)",
                    place,
                  )}
                />
              ))}
              {frameCrosses.map((place) => (
                <svg
                  key={place}
                  viewBox="0 0 17 17"
                  className={cn(
                    "absolute size-4.25 fill-current dark:opacity-40",
                    place,
                  )}
                >
                  <path d="M8 0h1v8h8v1H9v8H8V9H0V8h8z" />
                </svg>
              ))}
            </div>
            <a
              href="#/dashboard"
              // on a phone the reference's px would leave both links at the type's 0.75rem floor
              className={cn(
                fluidType,
                "block px-6 py-2 leading-(--text-lg--line-height) font-light tracking-tight transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring max-sm:text-base [--fs:20.25]",
              )}
            >
              Sign in
            </a>
          </div>
          {/* no frame, smaller and muted, so the framed link stays the one that draws the eye */}
          <a
            href="#/about"
            className={cn(
              fluidType,
              "px-4 py-2 font-light tracking-tight text-muted-foreground transition hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-sm:text-sm [--fs:18]",
            )}
          >
            Learn more
          </a>
        </div>
        {/* the closing tagline's line as far below the last guide line as in the reference
            (the headline stands 58.6 % of the window's height above it) */}
        <div className="absolute inset-x-0 top-[58.6cqh] grow px-2 [@container(width<=500px)]:static">
          <div
            aria-hidden="true"
            className={cn(
              "mx-auto mb-4 h-px w-16 bg-linear-to-r from-transparent via-border to-transparent dark:via-current dark:opacity-30",
              decoration,
            )}
          />
          <p
            className={cn(
              taglineType,
              fluidType,
              "text-center leading-(--text-sm--line-height) [--fs:15.75]",
            )}
          >
            <Words
              start={2200}
              step={50}
              words={"A first promise · a second promise · a third, kept short."
                .split(" ")
                .map((word, index) => (
                  <Flickering key={index} word={word} />
                ))}
            />
          </p>
          <div
            aria-hidden="true"
            className={cn(
              "mt-6 flex animate-word-appear justify-center gap-4 motion-reduce:animate-none",
              decoration,
            )}
            style={{ animationDelay: "3000ms" }}
          >
            <span className="size-1 rounded-full bg-current opacity-40" />
            <span className="size-1 rounded-full bg-current opacity-60" />
            <span className="size-1 rounded-full bg-current opacity-40" />
          </div>
        </div>
      </div>
    </main>
  );
}
