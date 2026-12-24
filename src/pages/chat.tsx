import { ArrowUp } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";

import { buttonVariants } from "@/components/ui/button";
import { EncryptedText } from "@/components/ui/encrypted-text";
import { cn } from "@/lib/utils";

// The scripted chat on the About page, rising in `start` ms after that page opens. It scrolls
// its conversation inside itself, so the page never moves. Every line is the fixed text below
// and a typed question is routed by keyword; no model is called and nothing typed is sent. Its
// text holds no digit (`tests/screen.ts`); its answers are placeholders to rewrite.

type Id =
  "start" | "how" | "pages" | "signIn" | "limits" | "privacy" | "unclear";

const suggested = {
  how: "How does it work?",
  limits: "What doesn't it do?",
  pages: "How do I add a page?",
  signIn: "How does sign-in work?",
} as const;

// In `next`, "dashboard" is the link to the Dashboard; `keys` are the words of a typed question
// that lead to the answer.
const answers: Record<
  Id,
  {
    says: string[];
    next: (keyof typeof suggested | "dashboard")[];
    keys?: string[];
  }
> = {
  start: {
    says: ["Welcome to sieve.", "What would you like to know?"],
    next: ["how", "limits", "dashboard"],
  },
  how: {
    says: [
      "This chat is scripted: every answer is fixed text, and a typed question finds its answer by the words it holds. Nothing is sent anywhere. Rewrite these answers for your own product, and keep each one short enough to read at a glance.",
    ],
    next: ["pages", "signIn", "limits", "dashboard"],
    keys: ["work", "works", "chat", "answer", "answers", "scripted"],
  },
  pages: {
    says: [
      "A page is one entry in the route table: its address, its name, and whether it needs a sign-in. The menu, the footer and the address bar all read that same entry, so a new page takes one line there and a module of its own.",
    ],
    next: ["signIn", "limits", "dashboard"],
    keys: ["page", "pages", "route", "routes", "menu", "add"],
  },
  signIn: {
    says: [
      "A protected page asks the API whether the browser is signed in, and shows the Login page in its place until it is. The development build has no sign-in at all, so every page opens there while you build it.",
    ],
    next: ["pages", "limits", "dashboard"],
    keys: ["sign", "signin", "login", "account", "accounts", "password"],
  },
  limits: {
    says: [
      "It calls no model and sends nothing you type. It holds no keys and stores no data. Its answers are placeholder text, there to be rewritten before the product opens.",
    ],
    next: ["how", "dashboard"],
    keys: ["model", "models", "doesn", "limit", "limits", "key", "keys"],
  },
  privacy: {
    says: [
      "Nothing you type leaves this page: the question box sends no request and keeps nothing once the page is closed.",
    ],
    next: ["how", "limits"],
    keys: ["type", "typed", "keep", "kept", "privacy", "store", "stored"],
  },
  unclear: {
    says: ["I don't know that one yet, and I won't guess. Try one of these."],
    next: ["how", "limits", "dashboard"],
  },
};

// ponytail: a keyword match, the first answer in this order holding a word of the question; a
// model router would replace it.
const routed: Id[] = ["privacy", "limits", "signIn", "pages", "how"];
function route(question: string): Id {
  const words = new Set(question.toLowerCase().match(/\p{L}+/gu));
  return (
    routed.find((id) => answers[id].keys?.some((key) => words.has(key))) ??
    "unclear"
  );
}

// The hero title's type (`hero.tsx`), a size smaller on a phone so the chat fits its width,
// semibold only in the suggestions and the question box.
const type = "text-[0.625rem] tracking-[0.2em] uppercase md:text-sm";

const chip = cn(
  buttonVariants({ variant: "ghost", size: "sm" }),
  "glass h-8 rounded-md px-3",
  type,
  "font-semibold",
);

// The bot "types": a line's characters REVEAL ms apart, the next line PAUSE ms after it, and
// the suggestions once it is done.
const REVEAL = 8;
const PAUSE = 100;
function typing(lines: string[]) {
  return lines.reduce((total, line) => total + line.length * REVEAL + PAUSE, 0);
}

// The bot's lines from `start` ms on, each decrypting from faint flickering letters.
function Says({ lines, start }: { lines: string[]; start: number }) {
  return (
    <div className={cn("flex flex-col gap-3 leading-relaxed", type)}>
      {lines.map((line, row) => {
        const at = start + typing(lines.slice(0, row));
        return (
          <p key={row} data-at={at}>
            <EncryptedText
              text={line}
              delayMs={at}
              revealDelayMs={REVEAL}
              encryptedClassName="text-muted-foreground/50"
            />
          </p>
        );
      })}
    </div>
  );
}

// One visitor question and the bot's answer; the opening has no question.
type Turn = { asked?: string; id: Id };

export function Chat({ start }: { start: number }) {
  const [turns, setTurns] = useState<Turn[]>([{ id: "start" }]);
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const group = useRef<HTMLFieldSetElement>(null);
  const picked = useRef(false);
  const answer = answers[turns.at(-1)!.id];
  const opened = start + typing(answers.start.says);

  // a new answer scrolls the conversation, never the window, to its end; after a suggestion,
  // whose button is gone, the focus moves to the first new one
  useEffect(() => {
    if (turns.length === 1) return;
    log.current?.scrollTo({ top: log.current.scrollHeight });
    if (picked.current)
      group.current
        ?.querySelector<HTMLElement>("button, a")
        ?.focus({ preventScroll: true });
    picked.current = false;
  }, [turns]);

  function ask(asked: string, id: Id) {
    setTurns((previous) => [...previous, { asked, id }]);
  }

  function send(event: FormEvent) {
    event.preventDefault();
    const asked = text.trim();
    if (!asked) return;
    ask(asked, route(asked));
    setText("");
  }

  const suggestions = (
    <fieldset
      key={turns.length}
      ref={group}
      aria-label="Suggestions"
      // clear of the question box, which stands half its height above the rows' boundary
      className="m-0 flex min-w-0 animate-word-appear flex-wrap justify-center gap-2 border-0 p-0 pb-9 motion-reduce:animate-none"
      style={{
        animationDelay: `${turns.length === 1 ? opened : typing(answer.says)}ms`,
      }}
    >
      {answer.next.map((next) =>
        next === "dashboard" ? (
          <a key={next} href="#/dashboard" className={chip}>
            Open the dashboard
          </a>
        ) : (
          <button
            key={next}
            type="button"
            className={chip}
            onClick={() => {
              picked.current = true;
              ask(suggested[next], next);
            }}
          >
            {suggested[next]}
          </button>
        ),
      )}
    </fieldset>
  );

  return (
    // two rows between the dots' columns from md up: the conversation and the suggestions,
    // then the question box centred on the rows' boundary, which is the page's middle until the
    // first question and the lower dots' row after it
    <section
      lang="en"
      aria-label="Chat"
      className={cn(
        "absolute inset-0 grid px-4 transition-[grid-template-rows] duration-250 motion-reduce:transition-none md:inset-x-(--gutter) md:px-0",
        turns.length === 1
          ? "grid-rows-[minmax(0,1fr)_minmax(0,1fr)]"
          : "grid-rows-[minmax(0,9fr)_minmax(0,1fr)]",
      )}
    >
      <div className="flex min-h-0 flex-col">
        <div
          ref={log}
          role="log"
          aria-label="Conversation"
          className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain pb-4 scrollbar-none md:pl-6"
        >
          {turns.map((turn, index) => (
            <Fragment key={index}>
              {turn.asked !== undefined && (
                <p
                  className={cn(
                    "glass ml-auto max-w-[85%] rounded-md px-4 py-2 wrap-anywhere",
                    type,
                  )}
                >
                  {turn.asked}
                </p>
              )}
              {index === 0 ? (
                // the page's top to its upper dots' row, the opening at its foot
                <div className="flex min-h-[20svh] shrink-0 flex-col justify-end pb-3">
                  <Says lines={answers[turn.id].says} start={start} />
                </div>
              ) : (
                <Says lines={answers[turn.id].says} start={0} />
              )}
            </Fragment>
          ))}
        </div>
        {suggestions}
      </div>
      {/* half its height above the second row's top, so the rows' boundary crosses its centre */}
      <form
        onSubmit={send}
        className="glass mx-auto -mt-6 flex h-12 w-full animate-word-appear items-center gap-2 rounded-md pr-1.5 pl-4 focus-within:ring-white/40 hover:ring-white/40 motion-reduce:animate-none md:w-[65%]"
        style={{ animationDelay: `${opened}ms` }}
      >
        <input
          aria-label="Your question"
          maxLength={200}
          value={text}
          onChange={(event) => setText(event.target.value)}
          // the left padding matches the send button's side, so the text centres on the bar
          className={cn(
            "min-w-0 flex-1 bg-transparent pl-7.5 text-center font-semibold outline-none",
            type,
          )}
        />
        <button
          type="submit"
          aria-label="Send"
          className={cn(
            buttonVariants({ size: "icon" }),
            "rounded-sm bg-white/70 text-black hover:bg-white/50",
          )}
        >
          <ArrowUp aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
