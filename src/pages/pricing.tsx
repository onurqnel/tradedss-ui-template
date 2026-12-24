import { cn } from "@/lib/utils";

import {
  decoration,
  Flickering,
  fluidTypeFromLg,
  gridSection,
  GridLine,
  gridLine,
  Guides,
  inset,
  square,
  tagline,
  Words,
} from "../decoration";

// The pricing section below the features, its copy a placeholder: from lg the two plans side by
// side in a grid of lines, one feature a row across both plans (a subgrid, so a wrapped line
// keeps the rows level), Pro marked by small squares on its four corners; below lg one plan
// above the other between the guide lines.

const plans = [
  {
    name: "Free",
    note: "No card needed",
    action: "Start free",
    href: "#/login",
    // [text, included]
    features: [
      ["First feature, included", true],
      ["Second feature, included", true],
      ["Third feature, included", true],
      ["Fourth feature, included", true],
      ["Fifth feature, to come", false],
      ["Sixth feature, to come", false],
    ],
  },
  {
    // not on sale yet: no `href`, so its action is a line of text
    name: "Pro",
    note: "Price to come",
    action: "Not open yet",
    features: [
      ["Everything in Free", true],
      ["Fifth feature, included", true],
      ["Sixth feature, included", true],
      ["A larger allowance", true],
      ["Alerts on what you follow", true],
      ["Answers first in line", true],
    ],
  },
] as const;

// a plan's action, the last row of its column
const action =
  "relative px-4 py-8 text-center text-base font-medium tracking-tight max-sm:col-span-full sm:text-xl [--fs:22.5]";

// the left ones centred on the crossings of the lines, the right ones ending on the card's
// edge, inside its box (`tests/screen.ts`)
const corners = [
  "top-0 left-0 -translate-1/2",
  "top-0 right-0 -translate-y-1/2",
  "bottom-0 left-0 -translate-x-1/2 translate-y-1/2",
  "bottom-0 right-0 translate-y-1/2",
];

export function Pricing() {
  return (
    <section
      lang="en"
      aria-label="Pricing"
      className={cn("relative isolate flex flex-col gap-10 pb-16", gridSection)}
    >
      <Guides />
      <div className="mx-(--gutter) px-4 text-center">
        <p
          className={cn(
            tagline,
            fluidTypeFromLg,
            "mb-6 font-semibold [--fs:15.75]",
          )}
        >
          <Words
            start={0}
            step={100}
            words={[<Flickering key="Pricing" word="Pricing" />]}
          />
        </p>
        <h2
          className={cn(
            fluidTypeFromLg,
            "text-2xl leading-tight font-extralight tracking-tight text-balance md:text-4xl [--fs:40.5]",
          )}
        >
          <Words
            start={800}
            step={75}
            words={"A plan for every reader.".split(" ")}
          />
        </h2>
      </div>

      <div className="relative">
        <GridLine place={gridLine.top} delay={250} />
        <GridLine place={gridLine.bottom} delay={1500} />
        <div className="mx-(--gutter) grid lg:grid-cols-2">
          {plans.map((plan, index) => (
            <section
              key={plan.name}
              aria-labelledby={`plan-${plan.name}`}
              // on a phone a block in the middle of the cell, at least 2rem in from either side:
              // the heading over the bullets and the features beside them, each row's in the
              // columns all rows share (a subgrid), so the widest feature sets the block's width
              className="relative row-span-8 grid grid-rows-subgrid max-sm:grid-cols-[minmax(1.25rem,1fr)_auto_auto_minmax(1.25rem,1fr)] max-sm:gap-x-3"
            >
              {index === 1 && (
                <>
                  <GridLine place={cn(gridLine.top, "lg:hidden")} delay={500} />
                  <GridLine
                    place={cn(gridLine.left, "max-lg:hidden")}
                    delay={500}
                  />
                  {corners.map((place, corner) => (
                    <span
                      key={place}
                      aria-hidden="true"
                      className={cn(
                        square,
                        "hidden lg:block",
                        place,
                        decoration,
                      )}
                      style={{ animationDelay: `${2000 + corner * 100}ms` }}
                    />
                  ))}
                </>
              )}
              <div
                className={cn(
                  inset,
                  "py-10 max-sm:col-[2/4] max-sm:px-0 sm:py-16",
                )}
              >
                <h3
                  id={`plan-${plan.name}`}
                  className={cn(
                    fluidTypeFromLg,
                    "text-3xl font-medium tracking-tight sm:text-[2.5rem]/12 [--fs:45]",
                  )}
                >
                  <Words start={1400} step={0} words={[plan.name]} />
                </h3>
                <p
                  className={cn(tagline, fluidTypeFromLg, "mt-3 [--fs:15.75]")}
                >
                  <Words start={1600} step={50} words={plan.note.split(" ")} />
                </p>
              </div>
              <ul className="row-span-6 grid grid-rows-subgrid max-sm:col-span-full max-sm:grid-cols-subgrid">
                {plan.features.map(([text, included], row) => (
                  <li
                    key={text}
                    className={cn(
                      inset,
                      fluidTypeFromLg,
                      "relative flex items-center gap-3 py-4 text-xs max-sm:col-span-full max-sm:grid max-sm:grid-cols-subgrid max-sm:px-0 sm:gap-4 sm:text-sm [--fs:15.75]",
                      !included && "text-muted-foreground/60",
                    )}
                  >
                    <GridLine place={gridLine.top} delay={750 + row * 100} />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 shrink-0 animate-word-appear motion-reduce:animate-none max-sm:col-start-2",
                        decoration,
                        included ? "bg-current" : "border border-current",
                      )}
                      style={{ animationDelay: `${1700 + row * 100}ms` }}
                    />
                    {/* one flex item, so the words keep their spaces */}
                    <span>
                      <Words
                        start={1700 + row * 100}
                        step={30}
                        words={text.split(" ")}
                      />
                    </span>
                  </li>
                ))}
              </ul>
              {"href" in plan ? (
                <a
                  href={plan.href}
                  className={cn(
                    fluidTypeFromLg,
                    action,
                    "transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  )}
                >
                  <GridLine
                    place={gridLine.top}
                    delay={750 + plan.features.length * 100}
                  />
                  <Words
                    start={1700 + plan.features.length * 100}
                    step={75}
                    words={[
                      ...plan.action
                        .split(" ")
                        .map((word) => <Flickering key={word} word={word} />),
                      "→",
                    ]}
                  />
                </a>
              ) : (
                <p
                  className={cn(
                    fluidTypeFromLg,
                    action,
                    "text-muted-foreground",
                  )}
                >
                  <GridLine
                    place={gridLine.top}
                    delay={750 + plan.features.length * 100}
                  />
                  <Words
                    start={1700 + plan.features.length * 100}
                    step={75}
                    words={plan.action.split(" ")}
                  />
                </p>
              )}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
