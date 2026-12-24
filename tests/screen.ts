import { expect, type Page } from "@playwright/test";

// How far in from either side of the page the vertical guide lines stand, in px: the page's own
// `--gutter` (`src/styles.css`), resolved against the page's width at this moment.
export function gutter(page: Page) {
  return page.evaluate(() => {
    const probe = document.createElement("div");
    probe.style.marginLeft = "var(--gutter)";
    document.body.append(probe);
    const px = parseFloat(getComputedStyle(probe).marginLeft);
    probe.remove();
    return px;
  });
}

// What a test's page has done so far: every request and WebSocket it opened, the document
// included, and the body of every answer from the API, real or faked. Those bodies are the
// served data the screen may show.
export type Watched = { requested: string[]; bodies: Promise<string>[] };

export function watch(page: Page): Watched {
  const watched: Watched = { requested: [], bodies: [] };
  page.on("request", (request) => watched.requested.push(request.url()));
  page.on("websocket", (socket) => watched.requested.push(socket.url()));
  page.on("response", (response) => {
    if (new URL(response.url()).pathname.startsWith("/api/"))
      watched.bodies.push(response.text().catch(() => ""));
  });
  return watched;
}

// The page's requests to the API once it has settled, so one made at mount counts too.
export async function apiRequests(page: Page, watched: Watched) {
  await page.waitForLoadState("networkidle");
  return watched.requested.filter((url) =>
    new URL(url).pathname.startsWith("/api/"),
  );
}

// Marks the document once a loading state enters the page, which may last a single frame, too
// short for an assertion on the screen: anything busy (`aria-busy="true"`).
export async function markLoading(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver((changes) => {
      for (const change of changes)
        for (const node of change.addedNodes)
          if (
            node instanceof Element &&
            (node.matches("[aria-busy='true']") ||
              node.querySelector("[aria-busy='true']"))
          )
            document.documentElement.setAttribute("data-saw-loading", "");
    }).observe(document, { childList: true, subtree: true });
  });
}

export function sawLoading(page: Page) {
  return page.locator("html").getAttribute("data-saw-loading");
}

// A word without the punctuation around it, as on screen.
function trim(word: string) {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

// The served data as words: each word of every text value and every number, keys left out. A
// body that is not JSON (an empty answer, an aborted request) holds none.
function servedWords(bodies: string[]) {
  const words = new Set<string>();
  const visit = (value: unknown): void => {
    if (typeof value === "string") {
      for (const word of value.split(/\s+/)) words.add(trim(word));
    } else if (typeof value === "number") {
      words.add(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value !== null && typeof value === "object") {
      Object.values(value).forEach(visit);
    }
  };
  for (const body of bodies) {
    try {
      visit(JSON.parse(body));
    } catch {
      continue;
    }
  }
  return words;
}

// Every state: no horizontal overflow, and no element whose content is wider than its box, a box
// that scrolls sideways excepted, since what it holds is reached by scrolling; every request so
// far went to the loopback host, so an external font, stylesheet, image or script fails the state
// it appears in; and every word on screen that holds a digit is a word or number of the served
// data, or of a fixed text marked `data-fixed`, so the page shows no number of its own.
export async function expectSafeScreen(page: Page, watched: Watched) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const cut = await page.locator("#root").evaluate((root) =>
    [...root.querySelectorAll("*")]
      // an SVG element has no CSS box of its own
      .filter((element) => !(element instanceof SVGElement))
      // text for screen readers only, clipped to nothing on purpose
      .filter((element) => !element.classList.contains("sr-only"))
      // a text field scrolls its own value: a long address or password is not cut
      .filter((element) => !(element instanceof HTMLInputElement))
      .filter(
        (element) =>
          element.scrollWidth > element.clientWidth + 1 &&
          !["auto", "scroll"].includes(getComputedStyle(element).overflowX),
      )
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(cut).toEqual([]);
  expect(
    watched.requested.filter((url) => new URL(url).hostname !== "127.0.0.1"),
  ).toEqual([]);
  const served = servedWords(await Promise.all(watched.bodies));
  const digitWords = (text: string) =>
    text
      .split(/\s+/)
      .map(trim)
      .filter((word) => /\d/.test(word));
  // the page's text and its fixed texts in one read, so a view that changes between two reads
  // cannot split them; each fixed word is excused once, so the same number anywhere else still
  // fails
  const [text, fixed] = await page
    .locator("#root")
    .evaluate((root: HTMLElement): [string, string] => [
      root.innerText,
      [...root.querySelectorAll<HTMLElement>("[data-fixed]")]
        .map((element) => element.innerText)
        .join("\n"),
    ]);
  const words = digitWords(text);
  for (const word of digitWords(fixed)) {
    const at = words.indexOf(word);
    if (at >= 0) words.splice(at, 1);
  }
  expect(words.filter((word) => !served.has(word))).toEqual([]);
}
